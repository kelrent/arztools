import { GOOGLE_CLOUD_KEY } from '~/envs';
import axios, { AxiosError } from 'axios';
import { Agent } from 'https';
import logger from '~/logger';

type ChannelInfo = {
  title: string;
  subs_count: number;
  subs_text: string;
  avatar_url: string;
};

function formatSubscribers(count: number): string {
  if (count >= 1_000_000_000) {
    return Math.floor(count / 1_000_000_000) + ' млрд. подписчиков';
  }

  if (count >= 1_000_000) {
    return Math.floor(count / 1_000_000) + ' млн. подписчиков';
  }

  if (count >= 1_000) {
    return Math.floor(count / 1_000) + ' тыс. подписчиков';
  }

  return count + ' подписчиков';
}

const httpsAgent = new Agent({
  family: 4,
  keepAlive: true,
  timeout: 10000
});

export default async (channelUrl: string): Promise<ChannelInfo | null> => {
  try {
    if (!GOOGLE_CLOUD_KEY) {
      logger.error('GOOGLE_CLOUD_KEY не определен в переменных окружения');
      return null;
    }

    if (!channelUrl || typeof channelUrl !== 'string') {
      return null;
    }

    let url: URL;
    try {
      url = new URL(channelUrl);
    } catch {
      return null;
    }

    if (!url.hostname.includes('youtube.com') && !url.hostname.includes('youtu.be')) {
      return null;
    }

    let channelId = '';
    const pathParts = url.pathname.split('/').filter(Boolean);

    if (pathParts.length === 2 && pathParts[0] === 'channel') {
      channelId = pathParts[1];
    } else if (pathParts.length === 2 && pathParts[0] === 'c') {
      const identifier = pathParts[1];
      const foundChannelId = await searchChannelByIdentifier(identifier);
      if (foundChannelId) channelId = foundChannelId;
    } else if (pathParts.length === 2 && pathParts[0] === 'user') {
      const identifier = pathParts[1];
      const foundChannelId = await searchChannelByIdentifier(identifier);
      if (foundChannelId) channelId = foundChannelId;
    } else if (pathParts.length === 1 && pathParts[0].startsWith('@')) {
      const identifier = pathParts[0];
      const foundChannelId = await searchChannelByIdentifier(identifier);
      if (foundChannelId) channelId = foundChannelId;
    } else if (pathParts.length >= 1) {
      const identifier = pathParts[1] || pathParts[0];
      const foundChannelId = await searchChannelByIdentifier(identifier);
      if (foundChannelId) channelId = foundChannelId;
    } else {
      return null;
    }

    if (!channelId) return null;

    const channelInfo = await getChannelInfo(channelId);
    return channelInfo;
  } catch (error) {
    logger.error('Ошибка при получении информации о YouTube канале:', error);
    return null;
  }
};

async function searchChannelByIdentifier(identifier: string): Promise<string | null> {
  try {
    if (!identifier || identifier.length === 0) {
      return null;
    }

    const encodedIdentifier = encodeURIComponent(identifier);
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q=${encodedIdentifier}&key=${GOOGLE_CLOUD_KEY}`;

    const searchRes = await axios.get(searchUrl, {
      httpsAgent,
      timeout: 10000,
      headers: {
        'User-Agent': 'VK-Bot/1.0.0'
      }
    });

    const searchData = searchRes.data;

    if (searchData.error) {
      logger.error('Ошибка YouTube API:', searchData.error);
      return null;
    }

    if (searchData.items && searchData.items.length > 0) {
      return searchData.items[0].snippet.channelId;
    }

    return null;
  } catch (error) {
    if (error instanceof AxiosError) {
      logger.error(`Ошибка API YouTube при поиске: ${error.response?.status} ${error.response?.statusText}`);
      if (error.response?.data) {
        logger.error('Детали ошибки поиска API:', error.response.data);
      }
    } else {
      logger.error('Ошибка при поиске канала:', error);
    }

    return null;
  }
}

async function getChannelInfo(channelId: string): Promise<ChannelInfo | null> {
  try {
    if (!channelId || channelId.length === 0) {
      return null;
    }

    const channelUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelId}&key=${GOOGLE_CLOUD_KEY}`;
    const res = await axios.get(channelUrl, {
      httpsAgent,
      timeout: 10000,
      headers: {
        'User-Agent': 'VK-Bot/1.0.0'
      }
    });

    const data = res.data;

    if (data.error) {
      logger.error('Ошибка YouTube API:', data.error);
      return null;
    }

    if (!data.items || data.items.length === 0) {
      return null;
    }

    const channel = data.items[0];

    if (!channel.snippet || !channel.statistics) {
      return null;
    }

    const title = channel.snippet.title;
    const subsCount = channel.statistics.subscriberCount;

    if (!title || typeof title !== 'string') {
      return null;
    }

    const subs_count = subsCount ? Number(subsCount) : 0;

    if (isNaN(subs_count) || subs_count < 0) {
      return null;
    }

    const subs_text = formatSubscribers(subs_count);

    const avatar_url = channel.snippet.thumbnails?.high?.url || channel.snippet.thumbnails?.medium?.url || channel.snippet.thumbnails?.default?.url || '';

    return { title, subs_count, subs_text, avatar_url };
  } catch (error) {
    if (error instanceof AxiosError) {
      logger.error(`Ошибка API YouTube при получении канала: ${error.response?.status} ${error.response?.statusText}`);
      if (error.response?.data) {
        logger.error('Детали ошибки API:', error.response.data);
      }
    } else {
      logger.error('Ошибка при получении информации о канале:', error);
    }

    return null;
  }
}

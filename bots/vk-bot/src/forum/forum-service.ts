import aesjs from 'aes-js';

const AesModes = aesjs.ModeOfOperation;
const AesUtils = aesjs.utils;

import logger from '~/logger';
import axios, { AxiosInstance } from 'axios';
import { Element } from 'happy-dom';
import { DAY_IN_MS_CONSTANT, windowFromHTML } from '~/constants';

export interface IForumServer {
  type: 'samp' | 'mobile' | 'crmp';
  name: string;
  url: string | null;
  techUrl: string | null;
  number: number;
}

export interface IForumServerComplaintsSection {
  id: number;
  name: string;
  url: string;
}

export class ForumError extends Error {
  name = 'ForumError';
}

export interface IForumStat {
  label: string;
  createTime: Date;
  latestTime: Date;
  latestUser: string | undefined;
  latestUserURL: string | undefined;
  createUser: string | undefined;
  urlTheme: string | undefined;
  status: {
    isLocked: boolean;
    isPinned: boolean;
  };
}

export class ForumService {
  public baseURL: string;
  private __session: AxiosInstance | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  get session(): AxiosInstance {
    if (!this.__session) {
      this.createSession().then((res) => (this.session = res));
      throw new ForumError('Has not session');
    }

    return this.__session;
  }

  set session(value: AxiosInstance | null) {
    this.__session = value;
  }

  async createSession() {
    const instance = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
      headers: {
        'accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9',
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36'
      }
    });

    try {
      let { data: reactProtectPage } = await instance.get<string>('/');

      const hreg = /\\x([A-F0-9]{2})/gi;
      reactProtectPage = reactProtectPage.replace(hreg, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

      const keys = reactProtectPage.match(/[a-f0-9]{32}/g);
      if (keys === null) {
        throw new Error('ReactLab: cannot get keys of jsscript in html');
      }

      const regGetCookie = /[a-z0-9]{32}","cookie","(?<cookieName>[a-z0-9-=]+)"/i;
      const [key, iv, cipher] = keys.map(AesUtils.hex.toBytes);

      const cookieName = regGetCookie.exec(reactProtectPage)?.groups?.cookieName ?? 'R3ACTLB=';
      const cookieValue = AesUtils.hex.fromBytes(new AesModes.cbc(key, iv).decrypt(cipher));
      const cookie = cookieName + cookieValue;

      instance.defaults.headers.cookie = cookie;

      const redirectedPage = await instance.get('/');
      if (!redirectedPage.headers) {
        throw new Error('RodinaSession: cannot get headers from redirectedPage');
      }

      const cookies = redirectedPage.headers['set-cookie']!.map((cookie) => cookie.split(';').shift()!);

      instance.defaults.headers.cookie = `${cookie}; ${cookies.join(';')}`;
      return instance;
    } catch (error) {
      logger.error('Ошибка при создании сессии форума:', error);
      return null;
    }
  }

  private async retryRequest<T>(requestFn: () => Promise<T>, maxRetries: number = 3, delay: number = 1000): Promise<T> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await requestFn();
      } catch (error: any) {
        if (error.response?.status === 503 && attempt < maxRetries) {
          logger.warn(`Попытка ${attempt}/${maxRetries} неудачна (503), повтор через ${delay}мс`);
          await new Promise((resolve) => setTimeout(resolve, delay * attempt));
          continue;
        }

        throw error;
      }
    }

    throw new Error('Все попытки исчерпаны');
  }

  async init() {
    this.session = await this.createSession();
    logger.log(`Сессия для ${this.baseURL} обновлена`);
  }

  private determineServerType(title: string): IForumServer['type'] | null {
    if (title.includes('Arizona Samp')) {
      return 'samp';
    }

    if (title.includes('Arizona Mobile')) {
      return 'mobile';
    }

    if (!title.includes('Arizona') || title.includes('Rodina')) {
      return 'crmp';
    }

    return null;
  }

  async getServers(): Promise<IForumServer[]> {
    const response = await this.session.get('/');
    const { document } = windowFromHTML(response.data);
    const categoriesEls = document.querySelectorAll('.block.block--category');

    const servers: IForumServer[] = [];
    for (const categoryEl of categoriesEls) {
      const title = categoryEl.querySelector('a')?.textContent || '';
      if (!title || title !== 'Игровые сервера') {
        continue;
      }

      const serverType = this.determineServerType(title);
      if (!serverType) {
        continue;
      }

      categoryEl.querySelectorAll('.node-title a[data-shortcut="node-description"]').forEach((nodeDescEl, index) => {
        const desc = nodeDescEl.textContent || '';
        const number = +(desc.match(/\d+/)?.[0] || '');

        servers.push({
          type: serverType,
          name: desc,
          url: nodeDescEl.getAttribute('href'),
          techUrl: null,
          number: desc.includes('Mobile') ? number + 100 : !desc.includes('Arizona') ? index + 1 + 500 : number
        });
      });
    }
    return servers;
  }

  async parseThreads(threadUrl: string, lastDays: number = 7) {
    const url = new URL(threadUrl, this.baseURL);
    url.searchParams.set('last_days', lastDays.toString());

    let nextPage: string | null = url.toString();
    const stats: IForumStat[] = [];
    let pageCount = 0;
    const cutoffTime = Date.now() - lastDays * DAY_IN_MS_CONSTANT;
    let shouldContinue = true;

    while (nextPage && shouldContinue) {
      pageCount++;
      const threadsResponse = await this.retryRequest(() => this.session.get(nextPage!));
      const { document } = windowFromHTML(threadsResponse.data);
      nextPage = document.querySelector('.pageNav-jump--next')?.getAttribute('href') || null;

      let hasRecentThreads = false;
      document.querySelectorAll('.structItem.structItem--thread').forEach((threadEl) => {
        const stat = this.extractThreadInfo(threadEl as Element);
        if (stat.latestTime.getTime() > cutoffTime) {
          stats.push(stat);
          hasRecentThreads = true;
        }
      });

      if (!hasRecentThreads) {
        shouldContinue = false;
      }
    }
    return { pageCount, stats };
  }

  private extractThreadInfo(threadEl: Element): IForumStat {
    const main = threadEl.querySelector('.structItem-cell--main');
    const latest = threadEl.querySelector('.structItem-cell--latest');
    const minor = threadEl.querySelector('.structItem-minor');

    const label = threadEl.querySelector('span.label')?.textContent || '';
    const createTime = new Date(main?.querySelector('time')?.getAttribute('datetime') || '');
    const latestTime = new Date(latest?.querySelector('time')?.getAttribute('datetime') || '');
    return {
      label,
      createTime,
      latestTime,
      latestUser: latest?.querySelector('.username')?.textContent?.trim(),
      latestUserURL: latest?.querySelector('.username')?.getAttribute('href')?.trim(),
      createUser: minor?.querySelector('.username')?.textContent?.trim(),
      urlTheme:
        Array.from(main?.querySelector('.structItem-title')?.querySelectorAll('a') ?? [])
          .at(-1)
          ?.getAttribute('href') ?? '',
      status: {
        isLocked: !!threadEl.querySelector('.structItem-status[title="Закрыта"]'),
        isPinned: !!threadEl.querySelector('.structItem-status[title="Закреплено"]')
      }
    };
  }

  async parseTech(url: string) {
    const serverList = await this.retryRequest(() => this.session.get(url));
    const { document } = windowFromHTML(serverList.data);
    const type = this.determineServerType(document.title);
    return Array.from(document.querySelectorAll('a[data-shortcut="node-description"]'))
      .map((e, number) => ({
        type,
        name: e.textContent?.match(/^(.+)\s+\[/)?.[1] ?? null,
        url: e.getAttribute('href'),
        number: type === 'samp' ? number : type === 'mobile' ? number + 100 : number + 501
      }))
      .filter((el) => el.name);
  }

  async getComplaintsSections(server: IForumServer) {
    const serverThreads = await this.retryRequest(() => this.session.get(String(server.url)));
    const { document } = windowFromHTML(serverThreads.data);
    const complaintEl = Array.from(document.querySelectorAll('a[data-shortcut="node-description"]')).find((e) => /жалобы/i.test(e?.textContent ?? ''));
    if (!complaintEl) {
      return [];
    }

    const newLnk = complaintEl.getAttribute('href');
    const complaintsThreads = await this.retryRequest(() => this.session.get(String(newLnk)));
    document.body.innerHTML = complaintsThreads.data;
    return Array.from(document.querySelectorAll('a[data-shortcut="node-description"]')).map((e) => ({
      name: e.textContent,
      url: e.getAttribute('href')
    }));
  }
}

export const arizonaForumService = new ForumService('https://forum.arizona-rp.com');
export const rodinaForumService = new ForumService('https://forum.rodina-rp.com');

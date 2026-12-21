import logger from '~/logger';
import { readFileSync, writeFileSync, existsSync, mkdirSync, createWriteStream } from 'fs';
import { get } from 'https';
import path from 'path';
import getYouTubeChannelInfo from '~/helpers/getYouTubeChannelInfo';
import wait from '~/helpers/wait';
import BaseCron from '~/structures/BaseCron';
import { SITES_DIR } from '~/envs';

const linksPath = path.join(SITES_DIR, 'arztools.tech', 'public', 'data', 'youtubers_links.json');
const resultPath = path.join(SITES_DIR, 'arztools.tech', 'public', 'data', 'youtubers.json');
const avatarsDir = path.join(SITES_DIR, 'storage.arztools.tech', 'youtubers');

type tYouTuber = {
  name: string;
  subscribers: string;
  avatar: string;
};

class updateLandingYoutubersCron extends BaseCron {
  constructor() {
    super({
      data: {
        name: 'updateLandingYoutubers',
        time: '30 7 * * *',
        description: 'Обновление ютуберов на https://arztools.tech/#youtubers',
        startOnAppStart: false
      },
      settings: undefined,
      beforeExecute: []
    });
  }

  downloadImage(url: string, destPath: string): Promise<boolean> {
    return new Promise((resolve) => {
      get(url, (res) => {
        if (res.statusCode !== 200) {
          logger.warn(`Не удалось скачать изображение ${url}, код ${res.statusCode}`);
          resolve(false);
          return;
        }

        const file = createWriteStream(destPath);
        res.pipe(file);

        file.on('finish', () => {
          file.close((err) => {
            if (err) {
              logger.warn(`Ошибка при закрытии файла ${destPath}:`, err);
            }

            resolve(true);
          });
        });
      }).on('error', (err) => {
        logger.error(`Ошибка скачивания ${url}:`, err.message);
        resolve(false);
      });
    });
  }

  override async cmd() {
    if (process.env.NODE_ENV === 'development') {
      return;
    }

    if (!existsSync(linksPath)) {
      logger.error(`Файл со списком ютуберов не найден: ${linksPath}`);
      return;
    }

    const url_list: string[] = JSON.parse(readFileSync(linksPath, 'utf-8'));
    const result: tYouTuber[] = [];

    if (!existsSync(avatarsDir)) {
      mkdirSync(avatarsDir, { recursive: true });
    }

    for (const url of url_list) {
      const channel = await getYouTubeChannelInfo(url);

      if (channel) {
        let fileName = path.basename(url) + '.jpg';

        const save_result = await this.downloadImage(channel.avatar_url, path.join(avatarsDir, fileName));

        if (!save_result) {
          logger.warn(`Не удалось получить аватарку канала: ${url}`);
          fileName = 'placeholder.jpg';
        }

        result.push({
          name: channel.title,
          subscribers: channel.subs_text,
          avatar: `https://storage.arztools.tech/youtubers/${fileName}`
        });

        logger.log(`Информация о канале ${channel.title} успешно получена: ${channel.subs_text}`);
      } else {
        logger.error(`Не удалось получить данные для канала: ${url}`);
      }

      await wait(1000);
    }

    writeFileSync(resultPath, JSON.stringify(result, null, 2), 'utf-8');
  }
}

export default new updateLandingYoutubersCron();

import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import { NewMessage } from 'telegram/events';
import { TG_API_ID, TG_API_HASH } from '~/envs';
import logger from '~/logger';
import messageHandler from './handlers/message';
import fs from 'fs';
import path from 'path';

class TelegramBot {
  public client: TelegramClient;
  private sessionPath: string;

  constructor() {
    this.sessionPath = path.join(process.cwd(), 'src/bots/telegram/session.txt');

    if (!this.checkSessionFile()) {
      logger.error('Файл сессии не найден!');
      logger.info('Для авторизации выполните команду: yarn telegram:auth');
      process.exit(1);
    }

    const sessionContent = fs.readFileSync(this.sessionPath, 'utf8');
    this.client = new TelegramClient(new StringSession(sessionContent), TG_API_ID, TG_API_HASH, {
      connectionRetries: 5
    });

    this.setupHandlers();
  }

  private setupHandlers(): void {
    this.client.addEventHandler(async (event) => {
      try {
        await messageHandler.handleMessage(event, this.client);
      } catch (error) {
        logger.error('Ошибка обработки сообщения:', error);
      }
    }, new NewMessage({}));
  }

  private checkSessionFile(): boolean {
    if (!fs.existsSync(this.sessionPath)) {
      return false;
    }

    const sessionContent = fs.readFileSync(this.sessionPath, 'utf8');
    if (!sessionContent.trim()) {
      return false;
    }

    return true;
  }

  public async start(): Promise<void> {
    logger.start('Запуск телеграм-бота...');

    try {
      await this.client.start({
        phoneNumber: async () => '',
        phoneCode: async () => '',
        password: async () => '',
        onError: (err) => {
          throw err;
        }
      });

      logger.success('Телеграм-бот успешно запущен!');
    } catch (error) {
      logger.error('Ошибка запуска телеграм-бота:', error);
      throw error;
    }
  }

  public async stop(): Promise<void> {
    logger.start('Остановка телеграм-бота...');
    try {
      await this.client.disconnect();
      logger.info('Телеграм-бот остановлен');
    } catch (error) {
      logger.error('Ошибка остановки телеграм-бота:', error);
    }
  }
}

const tg = new TelegramBot();

tg.start();

process.once('SIGINT', () => tg.stop());
process.once('SIGTERM', () => tg.stop());

export default tg;

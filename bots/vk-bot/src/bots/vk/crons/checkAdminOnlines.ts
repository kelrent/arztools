import { VK_CHAT_LOGS } from '~/envs';
import { IAdminUser } from '~/types';
import { getRandomId } from 'vk-io';
import logger from '~/logger';
import BaseCron from '~/structures/BaseCron';
import adminsService from '~/services/admins.service';
import cacheService from '~/services/cache.service';
import wait from '~/helpers/wait';
import vk from '~/bots/vk';
import getUserStatisticType from '~/helpers/getUserStatisticType';

interface LogsAnswer {
  nick: string;
  server: number;
  type: 'Прошлая неделя' | 'Текущая неделя';
  firstDate: Date;
  lastDate: Date;
  error?: {
    error_code: number;
    error_msg: string;
  };
  data?: Record<
    string,
    {
      online: number;
      sessions: number;
      login: number;
      report: number;
      ban: number;
      kick: number;
      jail: number;
      repmute: number;
      warn: number;
      unban: number;
      azp: number;
      opra: number;
      admin_level: number;
    }
  >;
}

class CheckerAdminOnlines extends BaseCron {
  private readonly PROGRESS_KEY = 'cron:checkAdminOnlines';

  constructor() {
    super({
      data: {
        name: 'CheckerAdminOnlines',
        time: '0 6 * * 1',
        description: 'Проверка онлайна администраторов каждый понедельник в 6 утра',
        startOnAppStart: false
      },
      settings: undefined,
      beforeExecute: []
    });
  }

  async checkAndResume() {
    const hasProgress = await this.getLastProcessed();
    if (hasProgress) {
      logger.log('Обнаружена незавершенная задача проверки онлайнов, продолжаем...');
      await this.execute();
    }
  }

  private async getLastProcessed(): Promise<{ nick: string; server: number } | null> {
    return await cacheService.get<{ nick: string; server: number }>(this.PROGRESS_KEY);
  }

  private async saveProgress(nick: string, server: number): Promise<void> {
    await cacheService.set(this.PROGRESS_KEY, { nick, server }, { lifetime: 14400 });
  }

  private async clearProgress(): Promise<void> {
    await cacheService.del(this.PROGRESS_KEY);
  }

  static async processUserData(user: IAdminUser, answer: LogsAnswer) {
    if (!answer.data) {
      if (answer.error) {
        logger.error(`[${user.server}]${user.nick}: ${answer.error.error_msg} [${answer.error.error_code}]`);
      }

      return;
    }

    for (const date in answer.data) {
      const data = answer.data[date];
      const dateForPrisma = new Date(CheckerAdminOnlines.datePack(date));
      dateForPrisma.setUTCHours(0, 0, 0, 0);

      const existingRecord = await adminsService.getAdminOnline(user.server, user.nick, dateForPrisma);

      if (existingRecord) {
        if (!existingRecord.data) {
          await adminsService.updateAdminOnline(existingRecord.id, {
            created_at: new Date().toISOString(),
            data: JSON.stringify(data)
          });
        }
      } else {
        await adminsService.createAdminOnline({
          nick: user.nick,
          server: user.server,
          date: dateForPrisma.toISOString().split('T')[0],
          data: JSON.stringify(data)
        });
      }
    }
  }

  static datePack = (date: string): string => date.split('.').reverse().join('-');

  static async fetchUserData(nick: string, server: number) {
    try {
      const data = await getUserStatisticType(nick, server, 2);
      return data as LogsAnswer | undefined;
    } catch (error) {
      logger.error(`Ошибка запроса:`, error);
      return undefined;
    }
  }

  override async cmd() {
    if (process.env.NODE_ENV === 'development') {
      return;
    }

    const ignoredNicks = ['Sam_Mason', 'Conor'];
    const users = await adminsService.getAdmins();
    const filteredUsers = users
      .filter((user) => user.accept && user.access > 0)
      .filter((user) => user.server !== 666 && user.server !== 0 && user.server !== 500 && !ignoredNicks.includes(user.nick))
      .sort((a, b) => a.server - b.server);
    const totalUsers = filteredUsers.length;
    const startTime = Date.now();
    let errorUsers = [];

    const lastProcessed = await this.getLastProcessed();
    let startIndex = 0;

    if (lastProcessed) {
      const lastIndex = filteredUsers.findIndex(
        (user) => user.nick === lastProcessed.nick && user.server === lastProcessed.server
      );
      if (lastIndex !== -1) {
        startIndex = lastIndex + 1;
        logger.log(`Продолжение проверки с [${startIndex + 1} / ${totalUsers}]`);
      }
    }

    for (let index = startIndex; index < filteredUsers.length; index++) {
      const user = filteredUsers[index];
      const userIndex = index + 1;
      const progress = ((userIndex / totalUsers) * 100) | 0;
      logger.log(`[${userIndex} / ${totalUsers}] [${progress}%] Проверяем [${user.server}]${user.nick} (Access: ${user.access})`);

      let answer;
      let attempt = 1;
      const retryStrategy = [15, 30, 60];
      const playerNick = `[${user.server}]${user.nick}`;

      do {
        answer = await CheckerAdminOnlines.fetchUserData(user.nick, user.server);
        if (!answer || answer.error) {
          const delay = retryStrategy[attempt - 1];
          logger.error(`Ошибка при проверке ${playerNick} [ Попытка: ${attempt}/${retryStrategy.length} через ${delay / 1000}с. ]`);
          logger.error(answer);
          await wait(delay);
        } else {
          break;
        }

        attempt++;
      } while (attempt <= retryStrategy.length);

      if (!answer || answer.error) {
        errorUsers.push(playerNick);
        await this.saveProgress(user.nick, user.server);
        continue;
      }

      await CheckerAdminOnlines.processUserData(user, answer);
      await this.saveProgress(user.nick, user.server);
      await wait(500);
    }

    await this.clearProgress();

    const diffTimeMin = ((Date.now() - startTime) / 1000 / 60) | 0;
    const messageLines = [
      'ℹ️ Окончен сбор онлайна ADMINS',
      ''
    ];

    messageLines.push(
      `⏳ Длительность ${diffTimeMin} мин.`,
      `✅ Проверено: ${totalUsers}`,
      `❌ Ошибки: ${errorUsers.length}`,
      ``,
      errorUsers.join(', ')
    );

    await vk.client.api.messages.send({
      peer_id: VK_CHAT_LOGS,
      random_id: getRandomId(),
      message: messageLines.join('\n').trim()
    });
  }
}

const checkerInstance = new CheckerAdminOnlines();
setTimeout(() => checkerInstance.checkAndResume(), 5000);

export default checkerInstance;

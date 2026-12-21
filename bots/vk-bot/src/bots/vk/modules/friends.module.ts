import { APIError, createCollectIterator, getRandomId } from 'vk-io';
import BaseModule from '~/structures/BaseModule';
import wait from '~/helpers/wait';
import vk from '~/bots/vk';
import logger from '~/logger';
import { VK_CHAT_LOGS } from '~/envs';

interface IFriendRequest {
  user_id: number;
  track_code: string;
  timestamp: number;
  first_name: string;
  last_name: string;
  can_access_closed: boolean;
  is_closed: boolean;
}

class FriendsModule extends BaseModule {
  constructor() {
    super({
      data: {
        name: 'FriendsModule',
        description: 'Система авто-добавления друзей для юзербота'
      }
    });
  }

  static async getFriendsRequests() {
    const iterator = createCollectIterator({
      api: vk.userBot.api,
      method: 'friends.getRequests',
      params: {
        need_viewed: 1,
        extended: 1
      },
      countPerRequest: 1000
    });

    const result = [];
    for await (const chunk of iterator) {
      if (chunk.items && Array.isArray(chunk.items)) {
        result.push(...chunk.items);
      }
    }
    return result as IFriendRequest[];
  }

  static async sendWarning(message: string) {
    try {
      await vk.client.api.messages.send({
        message,
        peer_id: VK_CHAT_LOGS,
        random_id: getRandomId()
      });
    } catch (err) {
      logger.error(`Варнинг в беседу не отправлен:`, err);
    }
  }

  override async cmd() {
    if (process.env.NODE_ENV === 'development') {
      return;
    }

    while (true) {
      try {
        const requests = await FriendsModule.getFriendsRequests();
        if (requests.length > 0) {
          for (let i = 0; i < requests.length; i++) {
            const request = requests[i];
            await vk.userBot.api.friends.add({ user_id: request.user_id });
            logger.success(`Пользователь добавлен в друзья: vk.ru/id${request.user_id}`);
            await wait(2_000);
          }
        }

        await wait(60_000);
      } catch (err: any) {
        if (err instanceof APIError) {
          if (err.code == 242) {
            logger.error(`Достигнут лимит друзей у юзербота, процесс добавления новых друзей остановлен!`);
            await FriendsModule.sendWarning('⚠️⚠️⚠️ Достигнут лимит друзей у юзербота, процесс добавления новых друзей остановлен! @all');
            break;
          } else if (err.code == 29) {
            logger.error(`Слишком много друзей добавлено юзерботом за последнее время, повторная попытка через 1 час!`);
            await FriendsModule.sendWarning('⚠️ Слишком много друзей добавлено юзерботом за последнее время, повторная попытка через 1 час!');
            await wait(3_600_000);
          } else {
            logger.error(`Ошибка от VK:`, err);
            const user_id = err.params.find((param) => param.key === 'user_id');
            const ping = user_id ? `@id${user_id.value} (пользователя)` : 'пользователя';
            await FriendsModule.sendWarning(`⚠️ Бот не смог добавить ${ping} в друзья\nПричина: ${err.message}`);
            await wait(60_000);
          }
        } else {
          logger.error(`Неизвестная ошибка при добавлении в друзья:`, err);
          await FriendsModule.sendWarning(`⚠️ Неизвестная ошибка при добавлении в друзья: ${err.message || "нет данных"}`);
          await wait(60_000);
        }
      }
    }
  }
}

export default new FriendsModule();

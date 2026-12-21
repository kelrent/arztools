import { VK_CHAT_ADMINS, VK_CHAT_LOGS } from '~/envs';
import { APIError, getRandomId } from 'vk-io';
import logger from '~/logger';
import BaseCron from '~/structures/BaseCron';
import vk from '~/bots/vk';
import adminsService from '~/services/admins.service';
import pingUser from '~/helpers/pingUser';

class CheckStaffConferences extends BaseCron {
  constructor() {
    super({
      data: {
        name: 'checkStaffConferences',
        time: '0 * * * *',
        description: 'Проверка конференции руководства Arizona Admins',
        startOnAppStart: false
      },
      settings: undefined,
      beforeExecute: []
    });
  }

  private async sendAlert(message: string): Promise<void> {
    try {
      await vk.client.api.messages.send({
        peer_id: VK_CHAT_LOGS,
        random_id: getRandomId(),
        message: `⚡ ${message}`
      });
    } catch (error) {
      logger.error('Ошибка отправки сообщения:', error);
    }
  }

  private async kickUser(member_id: number, message: string): Promise<void> {
    await vk.client.api.messages.send({
      peer_id: VK_CHAT_ADMINS,
      random_id: getRandomId(),
      message: message
    });

    await vk.client.api.messages.removeChatUser({
      chat_id: VK_CHAT_ADMINS - 2_000_000_000,
      member_id: member_id
    });
  }

  private async handleUserCheck(user: any, config: { project: string; peerId: number }): Promise<void> {
    if (user.is_admin || !user.member_id || user.member_id < 0 || vk.isDeveloper(user.member_id)) {
      return;
    }

    let userinfo;
    try {
      userinfo = await adminsService.getAdminByVkId(user.member_id);
      if (userinfo && userinfo.access < 6) {
        const message = `🫡 Прощай, @id${user.member_id} (${userinfo.nick ?? 'Неизвестный'}). Похоже, ты больше не руководитель своего сервера (ур. доступа: ${userinfo.access})`;
        try {
          await this.kickUser(user.member_id, message);
        } catch (err) {
          logger.error(err);
          await this.sendAlert(
            `Не удалось кикнуть участника ${await pingUser(user.member_id)} из беседы "${config.project}": ${err instanceof APIError ? err.message : 'Неизвестная ошибка (подробнее в консоли)'}`
          );
        }
      }
    } catch (err) {
      logger.error(err);
      await this.sendAlert(`Проверка пользователя ${await pingUser(user.member_id)} в беседе "${config.project}" не удалась, подробнее в консоли`);
    }
  }

  override async cmd() {
    if (process.env.NODE_ENV === 'development') {
      return;
    }

    const configuration: { project: string; peerId: number }[] = [
      {
        project: 'Руководство',
        peerId: VK_CHAT_ADMINS
      }
    ];

    for (const config of configuration) {
      try {
        const conference = await vk.client.api.messages.getConversationMembers({ peer_id: config.peerId });
        if (conference.items === undefined || conference.items.length < 1) {
          await this.sendAlert(`Проверка чата "${config.project}": список участников беседы пуст, возможно что-то пошло не так?`);
          return;
        }

        for (const user of conference.items) {
          await this.handleUserCheck(user, config);
        }
      } catch (err) {
        logger.error(err);
        await this.sendAlert(`Проверка пользователей беседы "${config.project}" завершилась ошибкой: ${err instanceof APIError ? err.message : 'Неизвестная ошибка (подробнее в консоли)'}`);
      }
    }
  }
}

export default new CheckStaffConferences();

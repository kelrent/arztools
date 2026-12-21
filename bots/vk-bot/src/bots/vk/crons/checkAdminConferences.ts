import logger from '~/logger';
import { APIError, getRandomId } from 'vk-io';
import { VK_CHAT_GOSDUMA, VK_CHAT_LOGS, VK_CHAT_PARLAMENT } from '~/envs';
import getFullNameById from '~/helpers/getFullNameById';
import BaseCron from '~/structures/BaseCron';
import vk from '~/bots/vk';
import authService from '~/services/auth.service';
import moderationService from '~/services/moderation.service';
import toolsService from '~/services/tools.service';
import { IUserDetail } from '~/types';

class CheckAdminConferences extends BaseCron {
  constructor() {
    super({
      data: {
        name: 'checkAdminConferences',
        time: '0 * * * *',
        description: 'Проверка президиума и госдумы',
        startOnAppStart: false
      },
      settings: undefined,
      beforeExecute: []
    });
  }

  private async alert(message: string) {
    await vk.client.api.messages.send({
      peer_id: VK_CHAT_LOGS,
      random_id: getRandomId(),
      message: `⚡ ${message}`
    });
  }

  private async kickUser(user: number, peer: number, project: string, nick: string, days: number = -1) {
    const messageText = [
      `😿 Привет, @id${user} (${nick}). Похоже, ты больше не админ — прощай!`,
      `Причина: ` + (days >= 0 ? `Неактив с тулса ${days} дн.` : 'Нет привязанных аккаунтов на сайте')
    ].join('\n');

    try {
      await vk.client.api.messages.send({
        peer_id: peer,
        random_id: getRandomId(),
        message: messageText
      });

      await vk.client.api.messages.removeChatUser({
        chat_id: peer - 2_000_000_000,
        member_id: user
      });
    } catch (err) {
      logger.error(err);
      await this.alert(`Не удалось кикнуть участника беседы "${project}": ${err instanceof APIError ? err.message : 'Неизвестная ошибка (подробнее в консоли)'}`);
    }
  }

  override async cmd() {
    if (process.env.NODE_ENV === 'development') {
      return;
    }

    const configuration: { project: string; peerId: number }[] = [
      {
        project: 'Госдума',
        peerId: VK_CHAT_GOSDUMA
      },
      {
        project: 'Парламент',
        peerId: VK_CHAT_PARLAMENT
      }
    ];

    const moderators = await moderationService.findAllModerators();
    const isModer = (vkId: number) => {
      return moderators.find((moder) => moder.vkId == vkId);
    };

    for (const config of configuration) {
      try {
        const conference = await vk.client.api.messages.getConversationMembers({ peer_id: config.peerId });
        if (conference.items === undefined || conference.items.length <= 0) {
          await this.alert(`Проверка чата "${config.project}": список участников беседы пуст, возможно что-то пошло не так?`);
          continue;
        }

        for (const user of conference.items) {
          if (user.is_admin || isModer(user.member_id) || user.member_id < 0 || vk.isDeveloper(user.member_id)) {
            continue;
          }

          const authProfile = await authService.getUserByVkId(user.member_id);
          let userDetail: IUserDetail | null = null;
          let days = -1;

          if (authProfile) {
            userDetail = await toolsService.getDetailInfoUser(Number(authProfile?.id));
            days = userDetail?.days ?? -1;

            if (days < 5) {
              continue;
            }
          }

          await this.kickUser(user.member_id, config.peerId, config.project, userDetail?.nick ?? (await getFullNameById(user.member_id)).name, days);
        }
      } catch (err) {
        logger.error(err);
        await this.alert(`Проверка пользователей беседы "${config.project}" завершилась ошибкой: ${err instanceof APIError ? err.message : 'Неизвестная ошибка (подробнее в консоли)'}`);
      }
    }
  }
}

export default new CheckAdminConferences();

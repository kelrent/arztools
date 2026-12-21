import { APIError } from 'vk-io';
import { MessageContext } from 'vk-io';
import { USER_BOT_ID } from '~/envs';
import BaseButton from '~/structures/BaseButton';
import SendVK from '~/structures/SendVK';
import conferenceService from '~/services/conference.service';
import vk from '~/bots/vk';
import wait from '~/helpers/wait';
import adminsService from '~/services/admins.service';
import getFullNameById from '~/helpers/getFullNameById';

class AddConferecnceButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'addconference', description: 'Добавление в беседу хелперов' },
      beforeExecute: [],
      settings: {
        type: 'text',
        access: 4,
        typeAccess: 'admins',
        devOnly: false,
        category: 'Admins',
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const memberId = ctx.messagePayload['vkid'];
    const type = Number(ctx.messagePayload['type']);
    const server = ctx.messagePayload['server'];
    if (!memberId || memberId === -1) {
      await SendVK.warn(ctx, 'Не найден ID пользователя в содержании кнопки!');
      return;
    }

    const admin = await adminsService.getAdminByVkIdAndActive(memberId);
    if (!admin) {
      await SendVK.danger(ctx, 'Пользователь не найден в Базе Данных!');
      return;
    }

    if (admin.server !== ctx.userdata.adminUser?.server) {
      await SendVK.warn(ctx, `Пользователь [id${memberId}|${(await getFullNameById(memberId)).name}] не привязан к Вашему серверу!`);
      return;
    }

    if (type === 1) {
      await ctx.send({
        message: `👀 Запущен процесс добавленя пользователя [id${admin.vkid}|${admin.vkname}] в беседы хелперов (~1 беседа в секунду)!`
      });

      const [conferences, conferencesBAdm] = await Promise.all([conferenceService.getConferenceRequired(server, 'addhelp'), conferenceService.getConferenceRequired(server, 'badm')]);
      const text = [];
      if (!conferences.length) {
        text.push('- Не найдено бесед хелперов!');
      }

      for (const conference of conferences) {
        if (!conference.uid) {
          text.push(`🛑 Беседа: "${conference.name} [№${conference.uid} | ${conference.peer}] | ID беседы в БД - ${conference.id} (uID not found)`);
          continue;
        }

        try {
          await vk.userBot.api.messages.addChatUser({
            chat_id: conference.uid,
            user_id: admin.vkid,
            visible_messages_count: 0
          });
          text.push(`✅ Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Успешно добавлен!`);
        } catch (error: any) {
          if (error instanceof APIError) {
            if (error.message.includes('user already in')) {
              text.push(`✅ Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Уже есть в беседе!`);
              continue;
            }

            if (error.code === 9) {
              text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: Возможно, пользователь не добавил в друзья @id${USER_BOT_ID} (бота) [Flood-Control]`);
              continue;
            }
          }

          text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: ${error.message}`);
        }
        await wait(1000);
      }

      text.push('Исключение из бесед будущих адм:');
      if (!conferencesBAdm.length) {
        text.push('- Не найдено бесед Будущих Администраторов!');
      }

      for (const conference of conferencesBAdm) {
        try {
          await vk.userBot.api.messages.removeChatUser({
            chat_id: conference.uid,
            member_id: admin.vkid
          });
          text.push(`✅ Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Успешно исключен!`);
        } catch (error: any) {
          if (error instanceof APIError) {
            if (error.code === 935) {
              text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: Пользователь не найден в беседе`);
              continue;
            }

            if (error.code === 15) {
              text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: имеет права администратора`);
              continue;
            }

            text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: ${error.message} [${error.code}]`);
          }

          text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: ${error.message}`);
        }
      }

      await ctx.send({
        message: `🐣 Завершено добавление пользователя [id${admin.vkid}|${admin.vkname}] в беседы хелперов:\n\nСтатус:\n` + text.join('\n'),
        disable_mentions: true
      });
    } else if (type === 2) {
      await ctx.send({
        message: `👀 Запущен процесс добавленя пользователя [id${admin.vkid}|${admin.vkname}] в беседы администраторов (~1 беседа в секунду)!`
      });

      const [conferences, conferencesBAdm] = await Promise.all([conferenceService.getConferenceRequired(server, 'addadm'), conferenceService.getConferenceRequired(server, 'badm')]);
      const text = [];
      if (!conferences.length) {
        text.push('- Не найдено бесед администраторов!');
      }

      for (const conference of conferences) {
        if (!conference.uid) {
          text.push(`🛑 Беседа: "${conference.name} [№${conference.uid} | ${conference.peer}] | ID беседы в БД - ${conference.id} (uID not found)`);
          continue;
        }

        try {
          await vk.userBot.api.messages.addChatUser({
            chat_id: conference.uid,
            user_id: admin.vkid,
            visible_messages_count: 0
          });
          text.push(`✅ Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Успешно добавлен!`);
        } catch (error: any) {
          if (error instanceof APIError) {
            if (error.message.includes('user already in')) {
              text.push(`✅ Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Уже есть в беседе!`);
              continue;
            }

            if (error.code === 9) {
              text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: Возможно, пользователь не добавил в друзья @id${USER_BOT_ID} (бота) [Flood-Control]`);
              continue;
            }
          }

          text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: ${error.message}`);
        }
        await wait(1000);
      }

      text.push('Исключение из бесед будущих адм:');
      if (!conferencesBAdm.length) {
        text.push('- Не найдено бесед Будущих Администраторов!');
      }

      for (const conference of conferencesBAdm) {
        try {
          await vk.userBot.api.messages.removeChatUser({
            chat_id: conference.uid,
            member_id: admin.vkid
          });
          text.push(`✅ Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Успешно исключен!`);
        } catch (error: any) {
          if (error instanceof APIError) {
            if (error.code === 935) {
              text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: Пользователь не найден в беседе`);
              continue;
            }

            if (error.code === 15) {
              text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: имеет права администратора`);
              continue;
            }

            text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: ${error.message} [${error.code}]`);
          }

          text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: ${error.message}`);
        }
      }

      await ctx.send({
        message: `🐣 Завершено добавление пользователя [id${admin.vkid}|${admin.vkname}] в беседы администраторов:\n\nСтатус:\n` + text.join('\n'),
        disable_mentions: true
      });
    }
  }
}

export default new AddConferecnceButton();

import { APIError } from 'vk-io';
import { USER_BOT_ID } from '~/envs';
import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import conferenceService from '~/services/conference.service';
import vk from '~/bots/vk';
import wait from '~/helpers/wait';
import adminsService from '~/services/admins.service';

class AddAdmCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'addadm', description: 'Добавление в беседу администрации 3-4 уровня' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 4,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const memberId = ctx.hasReplyMessage ? ctx.replyMessage?.senderId : await getMemberId(args[0] || '');
    if (!memberId || memberId === -1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ @link / reply ]\n👀 Посмотреть список бесед для добавления - /addadmlist`);
      return;
    }

    const admin = await adminsService.getAdminByVkIdAndActive(memberId);
    if (!admin) {
      await SendVK.danger(ctx, 'Пользователь не найден в Базе Данных!');
      return;
    }

    await ctx.send({
      message: `👀 Запущен процесс добавленя пользователя [id${admin.vkid}|${admin.vkname}] в беседы администраторов (~1 беседа в секунду)!`
    });

    const [conferences, conferencesBAdm] = await Promise.all([conferenceService.getConferenceRequired(admin.server, 'addadm'), conferenceService.getConferenceRequired(admin.server, 'badm')]);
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
        } else {
          text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: ${error.message}`);
        }
      }
    }

    await ctx.send({
      message: `🐣 Завершено добавление пользователя [id${admin.vkid}|${admin.vkname}] в беседы администраторов:\n\nСтатус:\n` + text.join('\n'),
      disable_mentions: true
    });
  }
}

export default new AddAdmCommand();

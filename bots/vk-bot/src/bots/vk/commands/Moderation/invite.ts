import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import getMemberId from '~/helpers/getUserIdByScreenName';
import conferenceService from '~/services/conference.service';
import adminsService from '~/services/admins.service';
import pingUser from '~/helpers/pingUser';
import { USER_BOT_ID } from '~/envs';

class InviteCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'invite', description: 'Пригласить пользователя в беседу' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 4,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Main',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  async addMember(user: number, peerId: number, message: string) {
    try {
      const result = await vk.userBot.api.friends.add({ user_id: user });
      if (result === 1) {
        return {
          message: `❕ Чтобы пригласить ${await pingUser(user, undefined, 'Gen')} в беседу, пользователю необходимо добавить в друзья ${await pingUser(USER_BOT_ID)}. От имени бота была отправлена заявка в друзья`
        };
      }

      try {
        await vk.userBot.api.messages.addChatUser({
          chat_id: peerId,
          user_id: user,
          visible_messages_count: 250
        });

        return { message };
      } catch (error: any) {
        if (error.message.includes('user already in')) {
          return { message: `💡 ${await pingUser(user)} уже состоит в беседе!` };
        }

        return { message: `⛔ Не удалось добавить пользователя!\nОшибка: ${error.message}` };
      }
    } catch {
      return { message: '⛔ Не удалось добавить пользователя!\nНеизвестная ошибка' };
    }
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const memberId = ctx.hasReplyMessage ? ctx.replyMessage?.senderId : await getMemberId(args[0] || '');
    if (!memberId || memberId === -1) {
      SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ @link / reply ]`);
      return;
    }

    if (memberId === ctx.senderId) {
      SendVK.warn(ctx, 'Нельзя добавить самого себя!');
      return;
    }

    const conference = await conferenceService.getConference(ctx.peerId - 2000000000);
    if (!conference) {
      SendVK.warn(ctx, 'Беседа не настроена!');
      return;
    }

    if (conference.uid === -1) {
      SendVK.warn(ctx, 'Не удалось получить ID диалога со стороны бота.');
      return;
    }

    if (conference.develop) {
      if (vk.isDeveloper(ctx.senderId)) {
        const result = await this.addMember(memberId, conference.uid, `➡️ ${await pingUser(ctx.senderId)} добавил ${await pingUser(memberId, undefined, 'Gen')} в беседу!`);
        ctx.send(result.message);
      } else {
        SendVK.warn(ctx, 'Приглашать в эту беседу могут только разработчики!');
      }

      return;
    }

    const adminUser = ctx.userdata.adminUser;

    if (!adminUser || adminUser.access === 0 || adminUser.accept === 0) {
      SendVK.warn(ctx, 'Ваш аккаунт в Arizona Admins отключен или не настроен! Обратитесь к руководству своего сервера!');
      return;
    }

    if (adminUser.access < 4) {
      SendVK.warn(ctx, 'Ваш уровень доступа не позволяет использовать данную команду!');
      return;
    }

    if (conference.server !== adminUser.server) {
      SendVK.warn(ctx, 'Приглашать можно только в беседу своего сервера!');
      return;
    }

    const adminMember = await adminsService.getAdminByVkIdAndActive(memberId);

    const pingSender = await pingUser(ctx.senderId, ctx.userdata.adminUser?.nick);
    const pingMember = await pingUser(memberId, adminMember ? adminMember.nick : undefined, 'Gen');
    const result = await this.addMember(memberId, conference.uid, `➡️ ${pingSender} добавил ${pingMember} в беседу!`);
    ctx.send(result.message);
    return;
  }
}

export default new InviteCommand();

import { APIError } from 'vk-io';
import { USER_BOT_ID } from '~/envs';
import { MessageContext } from 'vk-io';
import getFullNameById from '~/helpers/getFullNameById';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import conferenceService from '~/services/conference.service';
import getMemberId from '~/helpers/getUserIdByScreenName';
import vk from '~/bots/vk';
import pingUser from '~/helpers/pingUser';

class AddBdCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'addbd',
        description: `Добавить пользователя в беседу (через @id${USER_BOT_ID} (бота))`
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 5,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    if (ctx.userdata.adminUser.lvl <= 0) {
      await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      return;
    }

    const conference = await conferenceService.getConferencesByServerIdAndNotNullUID(ctx.userdata.adminUser.server);

    if (!args || (args.length < 1 && !ctx.hasReplyMessage)) {
      await SendVK.usage(
        ctx,
        `${ctx.userdata.cmdOnly} ([ID Беседы]) [@ping]
        ${conference.length > 0
          ? `✉️ Найдено ${conference.length} бесед сервера №${ctx.userdata.adminUser.server} ✉️\n
        ${conference.map((conf, index) => `${index + 1}) №${conf.uid} - ${conf.name}`).join('\n')}`
          : ''
        }`
      );
      return;
    }

    const id = args[0] ? +args[0] + 2000000000 : ctx.peerId;
    const isFindInUserBot = !!args[0];
    const memberId = ctx.hasReplyMessage ? ctx.replyMessage?.senderId : await getMemberId(args[args.length <= 2 ? 1 : 0] || '');
    if (!memberId || memberId === -1) {
      await SendVK.danger(ctx, 'Не удалось найти пользователя!');
      return;
    }

    if (memberId <= 0) {
      await SendVK.danger(ctx, 'Вы не можете указывать бота!');
      return;
    }

    if (ctx.senderId === id) {
      await SendVK.danger(ctx, 'Вы не можете не указывать UID беседы, если пишите в личные сообщения!');
      return;
    }

    await this.addUserToChat(ctx, memberId, id, isFindInUserBot);
  }

  private async addUserToChat(ctx: MessageContext, memberId: number, id: number, isFindInUserBot: boolean) {
    try {
      if (isFindInUserBot) {
        await this.checkFriendAndAdd(ctx, memberId, id);
      } else {
        const chatInfo = await vk.client.api.messages.getConversationsById({ peer_ids: id, extended: 0 });
        if (!chatInfo.items.length) {
          await SendVK.danger(ctx, 'Беседа не найдена!');
          return;
        }

        const title = chatInfo.items[0].chat_settings.title;
        const findUserChat = await vk.userBot.api.messages.searchConversations({ q: title, count: 1 });
        const idLocal = findUserChat.items[0]?.peer.local_id;
        if (!idLocal) {
          await SendVK.warn(ctx, 'Не удалось получить ID диалога!');
          return;
        }

        await this.checkFriendAndAdd(ctx, memberId, id);
      }
    } catch (error) {
      await this.handleAPIError(ctx, error, '[GENERAL]');
    }
  }

  private async checkFriendAndAdd(ctx: MessageContext, memberId: number, id: number) {
    try {
      const friend = await vk.userBot.api.friends.areFriends({ user_ids: memberId });
      if (friend[0].friend_status !== 3) {
        await SendVK.danger(ctx, `Пользователь не добавлен в беседу.\nПричина: Не находится в друзьях у ${await pingUser(USER_BOT_ID)}!`);
        return;
      }

      await this.addChatUser(ctx, memberId, id);
    } catch (error) {
      await this.handleAPIError(ctx, error, '[FRIEND]');
    }
  }

  private async addChatUser(ctx: MessageContext, memberId: number, id: number): Promise<void> {
    try {
      await vk.userBot.api.messages.addChatUser({
        chat_id: id - 2000000000,
        user_id: memberId,
        visible_messages_count: 0
      });
      const userName = await getFullNameById(memberId).then((r) => r.name);
      await ctx.send(`\uD83D\uDC9A Пользователь ${userName} добавлен в беседу!\n` + `⚠️ Если этого не произошло - добавляемому пользователю нужно добавить @id${USER_BOT_ID}(бота) в друзья`);
    } catch (error) {
      await this.handleAPIError(ctx, error, '');
    }
  }

  private async handleAPIError(ctx: MessageContext, error: any, context: string) {
    if (error instanceof APIError) {
      if (error.message.includes('user already in')) {
        await ctx.send(`❤️ Пользователь уже состоит в беседе ${context}`);
        return;
      }

      await ctx.send(`❤️ Пользователь не добавлен в беседу ${context}.\nПричина: ${error.message} (${error.code})`);
    } else {
      await ctx.send(`❤️ Пользователь не добавлен в беседу ${context}.\nПричина: ${error.message}`);
    }
  }
}

export default new AddBdCommand();

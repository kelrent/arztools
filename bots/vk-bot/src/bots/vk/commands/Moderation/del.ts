import { MessageContext } from 'vk-io';
import { MAIN_GROUP_ID, USER_BOT_ID } from '~/envs';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import moderationService from '~/services/moderation.service';
import vk from '~/bots/vk';
import pingUser from '~/helpers/pingUser';

class DelCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'del',
        description: 'Удалить чужое сообщение в беседе'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: moderationService.ACCESS_MODER_ONLY,
        typeAccess: 'moderation',
        aliases: [],
        devOnly: false,
        category: 'Moderation',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 1,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    if (!ctx.hasReplyMessage || !ctx.replyMessage) {
      await SendVK.usage(ctx, 'Используйте /del ответом на сообщение!');
      return;
    }

    const isDeveloper = vk.isDeveloper(ctx.senderId);
    const hasLimit = await moderationService.hasLimitOf(ctx.senderId, 'MSGDEL');

    if (!isDeveloper && hasLimit) {
      await SendVK.danger(ctx, 'Вы достигли лимита использования этой команды за сутки');
      return;
    }

    try {
      if ([MAIN_GROUP_ID, USER_BOT_ID].includes(ctx.replyMessage.senderId)) {
        throw new Error();
      }

      const res = await vk.client.api.messages.delete({
        peer_id: ctx.peerId,
        cmids: ctx.replyMessage.conversationMessageId,
        delete_for_all: true
      });

      if ('error' in res[0]) {
        throw new Error();
      }
    } catch {
      await SendVK.danger(ctx, 'Вы не можете удалить это сообщение');
      return;
    }

    await moderationService.logModerationAction(
      'MSGDEL',
      ctx.senderId,
      ctx.isChat ? ctx.peerId - 2_000_000_000 : ctx.peerId,
      ctx.replyMessage.senderId,
      ctx.replyMessage.hasText ? ctx.replyMessage.text : '[sticker/attachment]'
    );

    const pingModerator = await pingUser(ctx.senderId, ctx.userdata.vkName);
    await ctx.send({
      message: `🗑️ Модератор чата ${pingModerator} удалил чужое сообщение!`,
      disable_mentions: true
    });

    await vk.client.api.messages.delete({
      peer_id: ctx.peerId,
      cmids: ctx.conversationMessageId,
      delete_for_all: true
    });
  }
}

export default new DelCommand();

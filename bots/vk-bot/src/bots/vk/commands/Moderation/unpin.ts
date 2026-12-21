import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import vk from '~/bots/vk';
import SendVK from '~/structures/SendVK';
import moderationService from '~/services/moderation.service';
import pingUser from '~/helpers/pingUser';

class UnpinCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'unpin',
        description: 'Открепить закреплённое сообщение'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 4,
        typeAccess: 'moderation',
        aliases: [],
        devOnly: false,
        category: 'Moderation',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    if (!ctx.replyMessage) {
      await SendVK.danger(ctx, 'Не найдено сообщения для открепления!\nДля того, чтобы открепить сообщение - ответьте на него');
      return;
    }

    const admin = ctx.userdata.adminUser;
    const isModerator = !admin && ctx.userdata.botUser?.isModerator;
    const isDeveloper = vk.isDeveloper(ctx.senderId);
    const hasLimit = await moderationService.hasLimitOf(ctx.senderId, 'UNPINMSG');

    if (!isDeveloper && isModerator && hasLimit) {
      await SendVK.danger(ctx, 'Вы достигли лимита использования этой команды за сутки');
      return;
    }

    try {
      await vk.client.api.messages.unpin({
        peer_id: ctx.peerId,
        conversation_message_id: ctx.replyMessage.conversationMessageId
      });

      const role = isModerator ? 'Модератор чата' : 'Администратор';
      const pingModerator = await pingUser(ctx.senderId, ctx.userdata.vkName);
      await ctx.send(`📌 ${role} ${pingModerator} открепил сообщение!`, { disable_mentions: true });
    } catch {
      await SendVK.danger(ctx, 'Не удалось открепить это сообщение');
      return;
    }

    await moderationService.logModerationAction(
      'UNPINMSG',
      ctx.senderId,
      ctx.peerId - 2_000_000_000,
      undefined,
      ctx.replyMessage.hasText ? ctx.replyMessage.text : '[sticker/attachment]'
    );
  }
}

export default new UnpinCommand();

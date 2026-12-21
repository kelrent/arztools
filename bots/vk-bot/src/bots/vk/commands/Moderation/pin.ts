import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import vk from '~/bots/vk';
import SendVK from '~/structures/SendVK';
import moderationService from '~/services/moderation.service';
import pingUser from '~/helpers/pingUser';

class PinCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'pin',
        description: 'Закрепить сообщение для всех'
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
      await SendVK.danger(ctx, 'Не найдено сообщения для закрепления!\nДля того, чтобы закрепить сообщение - ответьте на него');
      return;
    }

    const admin = ctx.userdata.adminUser;
    const isModerator = !admin && ctx.userdata.botUser?.isModerator;
    const isDeveloper = vk.isDeveloper(ctx.senderId);
    const hasLimit = await moderationService.hasLimitOf(ctx.senderId, 'PINMSG');

    if (!isDeveloper && isModerator && hasLimit) {
      await SendVK.danger(ctx, 'Вы достигли лимита использования этой команды за сутки');
      return;
    }

    try {
      await vk.client.api.messages.pin({
        peer_id: ctx.peerId,
        conversation_message_id: ctx.replyMessage.conversationMessageId
      });

      const role = isModerator ? 'Модератор чата' : 'Администратор';
      const pingModerator = await pingUser(ctx.senderId, ctx.userdata.vkName);
      await ctx.send(`📌 ${role} ${pingModerator} закрепил сообщение!`, { disable_mentions: true });
    } catch {
      await SendVK.danger(ctx, 'Не удалось закрепить это сообщение');
      return;
    }

    await moderationService.logModerationAction(
      'PINMSG',
      ctx.senderId,
      ctx.peerId - 2_000_000_000,
      undefined,
      ctx.replyMessage.hasText ? ctx.replyMessage.text : '[sticker/attachment]'
    );
  }
}

export default new PinCommand();

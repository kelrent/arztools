import BaseButton from '~/structures/BaseButton';
import { AdminHistoryBuilder } from '~/bots/vk/shared/adminHistory';
import { MessageEventContext } from 'vk-io';
import vk from '~/bots/vk';

class AdminHistoryButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'adminHistory', description: 'История действий администратора' },
      beforeExecute: [],
      settings: {
        type: 'callback',
        devOnly: false,
        category: 'Admins',
        cooldown: 5,
        disabled: false,
        access: 1,
        typeAccess: 'admins'
      }
    });
  }

  protected async cmd(ctx: MessageEventContext): Promise<void> {
    const id = Number(ctx.eventPayload?.id);
    const page = ctx.eventPayload?.page;

    if (isNaN(id)) {
      await vk.snackbar(ctx, '❌ Ошибка валидации данных');
      return;
    }

    const builder = new AdminHistoryBuilder();

    if (!page) {
      const result = await builder.build({ id, page });
      if (!result.success) {
        await vk.snackbar(ctx, result.error);
        return;
      }

      await ctx.send(result.data);
    } else {
      const result = await builder.build({ id, page });
      if (!result.success) {
        await vk.snackbar(ctx, result.error);
        return;
      }

      await vk.client.api.messages.edit({
        peer_id: ctx.peerId,
        conversation_message_id: ctx.conversationMessageId,
        ...result.data
      });
    }
  }
}

export default new AdminHistoryButton();

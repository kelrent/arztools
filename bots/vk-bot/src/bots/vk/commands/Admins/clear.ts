import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';

class ClearCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'clear', description: 'Удалить N последних сообщений от бота' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 0,
        typeAccess: 'none',
        aliases: [],
        devOnly: true,
        category: 'AdminsTools',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const count = Number(args[0]);
    if (isNaN(count) || count < 1 || count > 100) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [1-100]`);
      return;
    }

    const messageIds = [];
    const max = ctx.conversationMessageId!;
    const min = max - (count - 1);
    for (let i = min; i <= max; i++) {
      messageIds.push(i);
    }

    await vk.client.api.messages
      .delete({
        peer_id: ctx.peerId,
        cmids: messageIds,
        delete_for_all: true
      })
      .catch(() => { });
  }
}

export default new ClearCommand();

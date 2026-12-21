import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';

class GetCFCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'getcf', description: 'Узнать ID текущего чата' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: false,
        category: 'Main',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const chatId = ctx.isChat ? ctx.peerId - 2_000_000_000 : ctx.peerId;
    await SendVK.debug(ctx, `Текущий ID диалога: ${chatId}\nТип диалога: ${ctx.isChat ? 'Беседа' : 'Личные сообщения'}`);
  }
}

export default new GetCFCommand();

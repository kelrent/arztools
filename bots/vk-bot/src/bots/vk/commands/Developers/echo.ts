import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import buildMessageAsHTML from '~/helpers/buildMessageAsHTML';

class EchoCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'echo', description: 'Повторить сообщение' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: true,
        category: 'Developers',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!ctx.text || args.length === 0) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [message (html-format supported)]`);
      return;
    }

    const text = ctx.text.slice(6);
    ctx.reply(buildMessageAsHTML(text));
  }
}

export default new EchoCommand();

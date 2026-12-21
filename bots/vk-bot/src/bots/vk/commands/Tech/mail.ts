import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import { EmailAccountsBuilder } from '~/bots/vk/shared/emailAccounts';
import chunkToLine from '~/helpers/chunkToLine';
import isEmailValid from '~/helpers/isEmailValid';

class MailCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'mail', description: 'Проверить привязки по почте' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
        typeAccess: 'tech',
        aliases: [],
        devOnly: false,
        category: 'Tech',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        logsCommand: true
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!args || args.length < 1) {
      await SendVK.usage(ctx, `${ctx.userdata.sign}${ctx.userdata.cmdName} [email] [0 / 1 (поиск банов, по умолчанию 1)]`);
      return;
    }

    const email = args[0];
    const checkBans = args[1] ? args[1] === '1' : true;

    if (!isEmailValid(email)) {
      await SendVK.danger(ctx, 'Вы указали почту в неправильном формате');
      return;
    }

    const message = await ctx.send(`🔎 Поиск привязанных аккаунтов к почте ${email}`);

    const builder = new EmailAccountsBuilder();
    const result = await builder.build({ email, checkBans });
    if (!result.success) {
      await message.editMessage({ message: result.error });
      return;
    }

    await message.deleteMessage({ delete_for_all: true }).catch(() => { });
    for (const [i, chunk] of chunkToLine(result.data.message, 35).entries()) {
      await ctx[i === 0 ? 'reply' : 'send']({ message: chunk });
    }
  }
}

export default new MailCommand();

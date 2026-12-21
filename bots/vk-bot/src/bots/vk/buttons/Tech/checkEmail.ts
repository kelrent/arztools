import { MessageEventContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import { EmailAccountsBuilder } from '~/bots/vk/shared/emailAccounts';
import vk from '~/bots/vk';
import chunkToLine from '~/helpers/chunkToLine';

class CheckEmailButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'checkEmail', description: 'Просмотр привязок по почте' },
      beforeExecute: [],
      settings: {
        type: 'callback',
        devOnly: false,
        category: 'Tech',
        cooldown: 5,
        disabled: false,
        access: 1,
        typeAccess: 'tech',
        logsCommand: true
      }
    });
  }

  private validateEmail(email: string) {
    return String(email).match(/^\S+@\S+\.\S+$/);
  }

  protected async cmd(ctx: MessageEventContext): Promise<void> {
    const email = ctx.eventPayload?.email;

    if (email === null) {
      await vk.snackbar(ctx, '🤷 К этому аккаунту не привязана почта');
      return;
    }

    if (!email || !this.validateEmail(email)) {
      await vk.snackbar(ctx, '❌ Ошибка валидации данных');
      return;
    }

    const message = await ctx.send(`🔎  Поиск привязанных аккаунтов к почте ${email}`);

    const builder = new EmailAccountsBuilder();
    const result = await builder.build({ email, checkBans: true }, async (current: number, total: number) => {
      if (current === total) {
        return;
      }

      await message
        .editMessage({
          message: `🔎 Поиск привязанных аккаунтов к почте ${email}\n\nПроверено: ${current} из ${total}`
        })
        .catch(() => { });
    });

    if (!result.success) {
      await message.editMessage({ message: result.error });
      return;
    }

    message.deleteMessage({ delete_for_all: true }).catch(() => { });

    for (const chunk of chunkToLine(result.data.message, 35)) {
      await ctx.send({ message: chunk });
    }
  }
}

export default new CheckEmailButton();

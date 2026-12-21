import BaseButton from '~/structures/BaseButton';
import chunkToLine from '~/helpers/chunkToLine';
import vk from '~/bots/vk';
import { MessageEventContext } from 'vk-io';
import { TGAccountsBuilder } from '~/bots/vk/shared/tgAccounts';

class CheckTGButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'checkTG', description: 'Просмотр привязок по Telegram' },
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

  protected async cmd(ctx: MessageEventContext): Promise<void> {
    const tgId = ctx.eventPayload?.tg;

    if (tgId === null) {
      await vk.snackbar(ctx, '🤷 К этому аккаунту не привязан Telegram');
      return;
    }

    if (!tgId || isNaN(tgId)) {
      await vk.snackbar(ctx, '❌ Ошибка валидации данных');
      return;
    }

    const message = await ctx.send(`🔎 Поиск привязанных аккаунтов к TG ID-${tgId}`);

    const builder = new TGAccountsBuilder();
    const result = await builder.build({ tgId, checkBans: true }, async (current: number, total: number) => {
      if (current === total) {
        return;
      }

      await message
        .editMessage({
          message: `🔎 Поиск привязанных аккаунтов к TG ID-${tgId}\n\nПроверено: ${current} из ${total}`
        })
        .catch(() => { });
    });

    if (!result.success) {
      await message.editMessage({ message: result.error });
      return;
    }

    message.deleteMessage({ delete_for_all: true }).catch(() => { });

    for (const chunk of chunkToLine(result.data.message, 35)) {
      await ctx.send({
        message: chunk,
        dont_parse_links: true
      });
    }
  }
}

export default new CheckTGButton();

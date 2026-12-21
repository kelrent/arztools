import BaseButton from '~/structures/BaseButton';
import chunkToLine from '~/helpers/chunkToLine';
import vk from '~/bots/vk';
import { MessageEventContext } from 'vk-io';
import { VKAccountsBuilder } from '~/bots/vk/shared/vkAccounts';

class CheckVKButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'checkVK', description: 'Просмотр привязок по ВК' },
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
    const vkId = ctx.eventPayload?.vk;

    if (vkId === null) {
      await vk.snackbar(ctx, '🤷 К этому аккаунту не привязан VK');
      return;
    }

    if (!vkId || isNaN(vkId)) {
      await vk.snackbar(ctx, '❌ Ошибка валидации данных');
      return;
    }

    const message = await ctx.send(`🔎 Поиск привязанных аккаунтов к VK ID-${vkId}`);

    const builder = new VKAccountsBuilder();
    const result = await builder.build({ vkId, checkBans: true }, async (current: number, total: number) => {
      if (current === total) {
        return;
      }

      await message
        .editMessage({
          message: `🔎 Поиск привязанных аккаунтов к VK ID-id${vkId}\n\nПроверено: ${current} из ${total}`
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

export default new CheckVKButton();

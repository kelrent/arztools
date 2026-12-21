import BaseButton from '~/structures/BaseButton';
import { KeyboardBuilder, MessageEventContext } from 'vk-io';
import { PlayerFullInfoBuilder } from '~/bots/vk/shared/playerFullInfo';
import vk from '~/bots/vk';

class GetFullInfoButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'getFullInfo', description: 'Поиск других аккаунтов игрока' },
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
    const player: string = String(ctx.eventPayload?.player);
    const server: number = Number(ctx.eventPayload?.server ?? ctx.userdata.techUser?.server);

    if (player === 'undefined' || isNaN(server)) {
      await vk.snackbar(ctx, '❌ Ошибка валидации данных');
      return;
    }

    const abortKey = `${ctx.userId}_fullinfo_btn`;

    const message = await ctx.send({
      message: `🔎 Поиск других аккаунтов игрока ${player} (сервер: №${server})`,
      keyboard: new KeyboardBuilder().inline().callbackButton({
        label: 'Отменить операцию',
        color: 'negative',
        payload: {
          command: 'abort',
          key: abortKey
        }
      })
    });

    const builder = new PlayerFullInfoBuilder();
    const result = await builder.build({ player, server, abortKey });
    if (!result.success) {
      await message.editMessage({
        message: result.error
      });
      return;
    }

    await message.editMessage(result.data);
  }
}

export default new GetFullInfoButton();

import BaseButton from '~/structures/BaseButton';
import { PlayerNamesBuilder } from '~/bots/vk/shared/playerNames';
import { MessageEventContext } from 'vk-io';
import vk from '~/bots/vk';
import logger from '~/logger';

class GetNameHistoryButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'getNameHistory', description: 'История изменения никнеймов' },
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
    const player = ctx.eventPayload?.player;
    const server = ctx.eventPayload?.server;

    if (!player || isNaN(server)) {
      await vk.snackbar(ctx, '❌ Ошибка валидации данных');
      return;
    }

    const message = await ctx.send(`🔎 Сбор истории смен никнеймов игрока ${player} (сервер: №${server})`);

    const builder = new PlayerNamesBuilder();
    const result = await builder.build({
      player,
      server
    });

    if (!result.success) {
      await message.editMessage({ message: result.error }).catch(logger.warn);
      return;
    }

    await message.editMessage(result.data).catch(logger.warn);
  }
}

export default new GetNameHistoryButton();

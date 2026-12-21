import BaseButton from '~/structures/BaseButton';
import { PlayerPropertyBuilder } from '~/bots/vk/shared/playerProperty';
import { MessageEventContext } from 'vk-io';
import vk from '~/bots/vk';
import logger from '~/logger';

class GetPropertyButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'getProperty', description: 'Просмотр информации о имуществе игрока' },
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

    const message = await ctx.send(`🔎 Получение имущества игрока ${player} (сервер: №${server})`);

    const builder = new PlayerPropertyBuilder();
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

export default new GetPropertyButton();

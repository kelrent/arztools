import BaseButton from '~/structures/BaseButton';
import { PlayerPunishesBuilder } from '~/bots/vk/shared/playerPunishes';
import logger from '~/logger';
import { MessageEventContext } from 'vk-io';
import vk from '~/bots/vk';

class GetPunishesButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'getPunishes', description: 'Просмотр истории наказаний' },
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
    const server = Number(ctx.eventPayload?.server);
    const page = ctx.eventPayload?.page;

    if (!player || isNaN(server)) {
      await vk.snackbar(ctx, '❌ Ошибка валидации данных');
      return;
    }

    const builder = new PlayerPunishesBuilder();

    if (!page) {
      const message = await ctx.send(`🔎 Сбор истории наказаний игрока ${player} (сервер: №${server})`);

      const result = await builder.build({ player, server, page });
      if (!result.success) {
        await message.editMessage({ message: result.error }).catch(logger.warn);
        return;
      }

      await message.editMessage(result.data);
    } else {
      const result = await builder.build({ player, server, page });
      if (!result.success) {
        vk.snackbar(ctx, result.error);
        return;
      }

      await vk.client.api.messages.edit({
        peer_id: ctx.peerId,
        conversation_message_id: ctx.conversationMessageId,
        ...result.data
      });
    }
  }
}

export default new GetPunishesButton();

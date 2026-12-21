import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import { PlayerPunishesBuilder } from '~/bots/vk/shared/playerPunishes';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import { getServerInfo } from '~/constants';

class CheckPunishCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'checkpunish', description: 'История наказаний игрока' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
        typeAccess: 'tech',
        aliases: ['cp', 'nak'],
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
    const player = args[0];
    const server = Number(args[1] ?? ctx.userdata.techUser?.server);

    if (!player || isNaN(server)) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [uid/nick] [server]`);
      return;
    }

    if (isServerNumberInvalid(server, true, false, false)) {
      await SendVK.danger(ctx, 'Номер сервера указан неверно! (Только Arizona RP)');
      return;
    }

    const serverInfo = await getServerInfo(server);
    if (!serverInfo) {
      await SendVK.danger(ctx, `Сервера с ID ${server} не существует!`);
      return;
    }

    const message = await ctx.send(`🔎 Сбор истории наказаний игрока ${player} (сервер: №${server})`);

    const builder = new PlayerPunishesBuilder();
    const result = await builder.build({ player, server });
    if (!result.success) {
      await message.editMessage({ message: result.error });
      return;
    }

    await message.editMessage(result.data);
  }
}

export default new CheckPunishCommand();

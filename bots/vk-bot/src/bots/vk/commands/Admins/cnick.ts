import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import { PlayerNamesBuilder } from '~/bots/vk/shared/playerNames';

class CNickCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'cnick', description: 'История смены никнеймов' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        specialAccess: { tech: 1 }
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!args || args.length < 1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [nick/uid] [server]`);
      return;
    }

    let selfServer = -1;
    let canSearchOtherServer = false;

    const { techUser, adminUser } = ctx.userdata;
    if (techUser && techUser.access > 0) {
      canSearchOtherServer = techUser.access >= 4;
      selfServer = techUser.server;
    } else if (adminUser && adminUser.access > 0) {
      canSearchOtherServer = adminUser.access >= 5;
      selfServer = adminUser.server;
    } else {
      await SendVK.warn(ctx, 'У вас недостаточно прав для использования этой команды!');
      return;
    }

    const player = args[0];
    let server = Number(args[1] ?? selfServer);

    if (isNaN(server) || server <= 0 || server >= 1001) {
      await SendVK.warn(ctx, 'Номер сервера указан неверно!');
      return;
    } else if (server !== server && !canSearchOtherServer) {
      await SendVK.warn(ctx, 'Ваш уровень доступа не позволяет смотреть информацию с других серверов!');
      return;
    }

    const message = await ctx.send(`🔎 Сбор истории смен никнеймов игрока ${player} (сервер: №${server})`);

    const builder = new PlayerNamesBuilder();
    const result = await builder.build({
      player,
      server
    });

    if (!result.success) {
      await message.editMessage({ message: result.error });
      return;
    }

    await message.editMessage(result.data);
  }
}

export default new CNickCommand();

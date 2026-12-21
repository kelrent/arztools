import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import { PlayerPropertyBuilder } from '~/bots/vk/shared/playerProperty';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import { getServerInfo } from '~/constants';

class PCarsCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'prop', description: 'Список имущества игрока' },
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
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!args || args.length < 1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [nick/uid] [server]`);
      return;
    }

    const techUser = ctx.userdata.techUser!;

    const player = args[0];
    const server = Number(args[1] ?? techUser.server);

    if (isServerNumberInvalid(server, true, false, false)) {
      await SendVK.danger(ctx, 'Номер сервера указан неверно! (Только Arizona RP)');
      return;
    } else if (techUser.access <= 3 && server !== techUser.server) {
      await SendVK.danger(ctx, 'Ваш уровень доступа не позволяет проверять игроков с чужих серверов!');
      return;
    }

    const serverInfo = await getServerInfo(server);
    if (!serverInfo) {
      await SendVK.danger(ctx, `Сервера с ID ${server} не существует!`);
      return;
    }

    const message = await ctx.send(`🔎 Получение имущества игрока ${player} (сервер: №${server})`);

    const builder = new PlayerPropertyBuilder();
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

export default new PCarsCommand();

import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import { PlayerFullInfoBuilder } from '~/bots/vk/shared/playerFullInfo';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import { getServerInfo } from '~/constants';
import { KeyboardBuilder } from 'vk-io';

class FullInfoCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'fullinfo', description: 'Поиск других аккаунтов игрока' },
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
        cooldown: 10,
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

    const techUser = ctx.userdata.techUser!;
    if (techUser.access < 5 && server !== techUser.server) {
      await SendVK.danger(ctx, 'Ваш уровень доступа не позволяет проверять игроков с чужих серверов!');
      return;
    }

    const serverInfo = await getServerInfo(server);
    if (!serverInfo) {
      await SendVK.danger(ctx, `Сервера с ID ${server} не существует!`);
      return;
    }

    const abortKey = `${ctx.senderId}_fullinfo_cmd`;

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
      await message.editMessage({ message: result.error });
      return;
    }

    message.deleteMessage({ delete_for_all: true }).catch(() => { });
    await ctx.reply(result.data);
  }
}

export default new FullInfoCommand();

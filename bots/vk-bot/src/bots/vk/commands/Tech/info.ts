import { KeyboardBuilder } from 'vk-io';
import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import { PlayerInfoBuilder } from '~/bots/vk/shared/playerInfo';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import { getServerInfo } from '~/constants';

class InfoCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'info', description: 'Информация о пользователе' },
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

    const techUser = ctx.userdata.techUser!;
    if (server !== techUser.server && techUser.access < 5) {
      if (ctx.isDM) {
        await ctx.send('Извините, но в личных сообщениях данная информация недоступна.\nЧтобы получить доступ, обратитесь в беседу технической администрации');
        return;
      }

      await ctx.send({
        message: `⚙️ Вы можете просматривать только сервер №${techUser.server}`,
        keyboard: new KeyboardBuilder().inline().callbackButton({
          label: 'Принять форму',
          color: 'positive',
          payload: {
            command: 'infoForm',
            server: server,
            nickname: player,
            executor: ctx.senderId
          }
        })
      });
      return;
    }

    const message = await ctx.send(`🔎 Поиск информации о пользователе ${player} (сервер: №${server})`);

    const builder = new PlayerInfoBuilder();
    const result = await builder.build({ player, server, showExecutorInfo: false });
    if (!result.success) {
      await message.editMessage({ message: result.error });
      return;
    }

    await message.editMessage(result.data);
  }
}

export default new InfoCommand();

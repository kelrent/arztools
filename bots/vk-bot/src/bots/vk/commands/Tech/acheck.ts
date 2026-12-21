import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import Shinoa from '~/structures/Shinoa';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import logger from '~/logger';
import { getServerInfo } from '~/constants';

class ACheckCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'acheck',
        description: 'Проверить аккаунт на админку (Arizona RP)'
      },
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

    let fullName = `[${server.toString().padStart(2, '0')}]${player}`;

    await Shinoa.getAdminInfo(server, player)
      .then(async (r) => {
        const data = r.data.data;
        if (!data || data.length === 0) {
          await SendVK.danger(ctx, `Игрок ${fullName} не найден!`);
          return;
        }

        const admin = data[0];
        fullName = `[${server.toString().padStart(2, '0')}]${admin.name}`;

        if (admin.level > 0) {
          await ctx.reply(`✅ ${fullName} - ${admin.level} уровень админки`);
        } else {
          await ctx.reply(`❌ ${fullName} - Не администратор`);
        }
      })
      .catch(async (e) => {
        logger.error(e);
        if (e.response?.message) {
          await ctx.send({ message: `⚠️ Ошибка от Shinoa: ${e.response.message}` });
          return null;
        }

        await ctx.send({ message: `⚠️ Ошибка от Shinoa: ${e.message} [#${e.statusCode || 'N/A'}]` });
      });
  }
}

export default new ACheckCommand();

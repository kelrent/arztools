import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import { getServerInfo } from '~/constants';
import Shinoa from '~/structures/Shinoa';
import logger from '~/logger';

class UIDCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'uid',
        description: 'Получить UID игрока (или ник по UID)'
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
    const name = args[0];
    const server = Number(args[1] ?? ctx.userdata.techUser?.server);

    if (!name || isNaN(server)) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [uid/nick] [server]`);
      return;
    }

    if (isServerNumberInvalid(server, true, false, false)) {
      await SendVK.danger(ctx, 'Номер сервера указан неверно (только Arizona RP)!');
      return;
    }

    const serverInfo = await getServerInfo(server);
    if (!serverInfo) {
      await SendVK.danger(ctx, `Сервера с ID ${server} не существует!`);
      return;
    }

    try {
      const answer = await Shinoa.player(name, server);
      await ctx.send(`ℹ️ [${server.toString().padStart(2, '0')}]${answer.data.data.info.name} - ${answer.data.data.info.id}`);
    } catch (e: any) {
      logger.error(e);
      await ctx.send(e.response?.message ? `⚠️ Ошибка от Shinoa: ${e.response.message}` : `⚠️ Ошибка от Shinoa: ${e.message} [#${e.statusCode || 'N/A'}]`);
    }
  }
}

export default new UIDCommand();

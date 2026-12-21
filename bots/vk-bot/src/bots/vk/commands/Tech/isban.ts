import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import Shinoa from '~/structures/Shinoa';
import logger from '~/logger';
import { getTimeAgo } from '~/helpers/timeAgoInit';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import { getServerInfo } from '~/constants';

const timeAgo = getTimeAgo();

class IsBanCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'isban',
        description: 'Проверить игрока на блокировку'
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
      await SendVK.danger(ctx, 'Номер сервера указан неверно! (Только Arizona RP)');
      return;
    }

    const serverInfo = await getServerInfo(server);
    if (!serverInfo) {
      await SendVK.danger(ctx, `Сервера с ID ${server} не существует!`);
      return;
    }

    const message = await ctx.reply(`⌛ Выполнение запроса..`);

    await Shinoa.punish(name, server)
      .then(async (r) => {
        const { ban } = r.data;

        if (!ban) {
          await message.editMessage({ message: `✅ Аккаунт не заблокирован` });
          return;
        }

        const banDate = new Date(ban.bandate);
        const unbanDate = new Date(ban.unbandate);

        const banAgo = timeAgo.format(banDate);
        const unbanAgo = timeAgo.format(unbanDate);
        const daysCount = Math.ceil((unbanDate.getTime() - banDate.getTime()) / (1000 * 60 * 60 * 24));

        await message.editMessage({
          message: [
            `❌ Аккаунт ${ban.nickname} заблокирован`,
            ``,
            `Заблокировал: ${ban.admin}`,
            `Причина: ${ban.reason}`,
            `Количество дней: ${daysCount}`,
            `Дата блокировки: ${ban.bandate} (${banAgo})`,
            `Дата разблокировки: ${ban.unbandate} (${unbanAgo})`
          ].join('\n')
        });
        return;
      })
      .catch(async (e) => {
        logger.error(e);
        if (e.response?.message) {
          await message.editMessage({ message: `⚠️ Ошибка от Shinoa: ${e.response.message}` });
          return null;
        }

        await message.editMessage({ message: `⚠️ Ошибка от Shinoa: ${e.message} [#${e.statusCode || 'N/A'}]` });
      });
  }
}

export default new IsBanCommand();

import { MessageContext } from 'vk-io';
import { getServerInfo } from '~/constants';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import isValidDate from '~/helpers/isValidDate';
import { PlayerOnlineBuilder } from '~/bots/vk/shared/playerOnline';
import parseDate from '~/helpers/parseDate';
import { KeyboardBuilder } from 'vk-io';
import { dateToHuman } from '~/helpers/dateFormatHelper';

class OnlineCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'online', description: 'Посмотреть онлайн администратора' },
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
        logsCommand: true,
        specialAccess: { tech: 1 }
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    let selfServer = -1;
    let canSearchOtherServer = false;
    let maxDaysRange = 180;

    const { techUser, adminUser } = ctx.userdata;
    if (techUser && techUser.access > 0) {
      canSearchOtherServer = techUser.access >= 3;
      selfServer = techUser.server;
    } else if (adminUser && adminUser.access > 0) {
      canSearchOtherServer = adminUser.access >= 5;
      selfServer = adminUser.server;
    } else {
      await SendVK.warn(ctx, 'У вас недостаточно прав для использования этой команды!');
      return;
    }

    if (canSearchOtherServer) {
      maxDaysRange *= 4;
    }

    if (!args || args.length < 1) {
      await SendVK.usage(
        ctx,
        [
          `${ctx.userdata.cmdOnly} [nick] (server) (начальная дата) (конечная дата)`,
          ``,
          `💡 Полезная информация:`,
          `1) Временной промежуток должен быть не более ${maxDaysRange} дней`,
          `2) Конечную дату можно не указывать, если вам нужно узнать онлайн до текущей`,
          `3) Дата указывается в формате ДД.ММ.ГГГГ`,
          `4) Если не указывать временной промежуток, будет выбраны последние 7 дней`,
          `5) Для Arizona V можно просматривать только онлайн администрации`
        ].join('\n')
      );
      return;
    }

    const findNick = args[0];
    const findServer = Number(args[1] ?? selfServer);

    if (isNaN(findServer) || findServer <= 0) {
      await SendVK.warn(ctx, 'Номер сервера указан неверно!');
      return;
    } else if (findServer !== selfServer && !canSearchOtherServer) {
      await SendVK.warn(ctx, 'Вы не можете получать онлайн игроков с других серверов!');
      return;
    }

    const weekAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
    weekAgo.setUTCHours(0, 0, 0, 0);
    let argsDateFirst = null;
    let argsDateLast = null;

    if (args[2]) {
      const formattedDate = args[2].replace(/,/g, '.');
      if (!isValidDate(formattedDate)) {
        await SendVK.warn(ctx, 'Формат начальной даты указан неверно! (ДД.ММ.ГГГГ)');
        return;
      }

      argsDateFirst = formattedDate;
    }

    if (args[3]) {
      const formattedDate = args[3].replace(/,/g, '.');
      if (!isValidDate(formattedDate)) {
        await SendVK.warn(ctx, 'Формат конечной даты указан неверно! (ДД.ММ.ГГГГ)');
        return;
      }

      argsDateLast = formattedDate;
    }

    const nowDate = new Date();
    nowDate.setUTCHours(23, 59, 59);
    if (argsDateFirst) {
      argsDateFirst = new Date(parseDate(argsDateFirst) + ' 03:00:00');
    }

    const firstDate = argsDateFirst ?? weekAgo;

    if (argsDateLast) {
      argsDateLast = new Date(parseDate(argsDateLast) + ' 03:00:00');
      argsDateLast.setUTCHours(23, 59, 59);
    }

    const lastDate = argsDateLast ?? nowDate;

    const daysCount = Math.round((+lastDate - +firstDate) / 1000 / 60 / 60 / 24);
    if (daysCount < 0) {
      await SendVK.warn(ctx, 'Конечная дата не может быть раньше начальной!');
      return;
    }

    if (daysCount >= maxDaysRange + 1) {
      await SendVK.warn(ctx, `Укажите не более ${maxDaysRange} дней для проверки!`);
      return;
    }

    const serverInfo = await getServerInfo(+findServer);
    if (!serverInfo) {
      await SendVK.warn(ctx, 'Неизвестный номер сервера!');
      return;
    }

    const abortKey = `${ctx.senderId}_online_cmd`;

    const message = await ctx.reply({
      message: `⏳ | Выполняется подсчёт онлайна пользователя ${findNick} [${serverInfo.name}] в период с ${dateToHuman(new Date(firstDate), false)} по ${dateToHuman(new Date(lastDate), false)}\n\nЭто может занять некоторое время, пожалуйста, сохраняйте терпение...`,
      keyboard: new KeyboardBuilder().inline().callbackButton({
        label: 'Отменить операцию',
        color: 'negative',
        payload: {
          command: 'abort',
          key: abortKey
        }
      })
    });

    const builder = new PlayerOnlineBuilder();
    const result = await builder.build({
      nickname: findNick,
      server: +findServer,
      firstDate: new Date(firstDate),
      lastDate: new Date(lastDate),
      showAdminLevel: false,
      abortKey
    });

    if (!result.success) {
      await message.deleteMessage({ delete_for_all: true }).catch(() => { });
      await ctx.reply({ message: result.error });
      return;
    }

    await message.editMessage(result.data);
  }
}

export default new OnlineCommand();

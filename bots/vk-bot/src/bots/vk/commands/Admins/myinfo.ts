import { MessageContext } from 'vk-io';
import { getServerInfo } from '~/constants';
import { KeyboardBuilder } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import getFullNameById from '~/helpers/getFullNameById';
import serversService from '~/services/servers.service';
import adminsService from '~/services/admins.service';

interface OnlineArguments {
  nick: string;
  server?: number;
}

class MyInfoCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'me',
        description: 'Посмотреть информацию об администраторе'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
        typeAccess: 'admins',
        aliases: ['myinfo', 'find'],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  parseOnlineArguments = (text: string): OnlineArguments => {
    const def = /^(?<nick>\S+)$/i;
    const withServer = /^(?:(?:(?<isMobile>[mм])|)(?<server>\d+))\s+(?<nick>\S+)$/i;
    if (def.test(text)) {
      const { nick } = def.exec(text)!.groups!;
      return { nick, server: -1 };
    }

    if (withServer.test(text)) {
      const { nick, isMobile, server } = withServer.exec(text)!.groups!;
      return {
        nick: nick,
        server: +server + (isMobile ? 100 : 0)
      };
    }

    return {
      nick: text,
      server: -1
    };
  };

  protected async cmd(ctx: MessageContext, _args: string[]): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    if (ctx.userdata.adminUser.lvl <= 0) {
      await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      return;
    }

    let userId: number | undefined = -1;
    let findUser = null;
    if (ctx.userdata.cmdName === 'find') {
      const args = this.parseOnlineArguments(_args.join(' '));
      if (args.nick === '' && !ctx.hasReplyMessage) {
        await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [сервер (для 6+ доступа)] [никнейм / vk / discord / prefix]`);
        return;
      }

      if (!args || !args.server || args.server === -1) {
        args.server = ctx.userdata.adminUser.server;
      }

      if (args.server !== ctx.userdata.adminUser.server && ctx.userdata.adminUser.access < 6) {
        await ctx.reply('🙅‍♂️ Искать пользователей с других серверов можно с 6-го уровня доступа');
        return;
      }

      userId = ctx.hasReplyMessage ? ctx.replyMessage?.senderId : await getMemberId(args.nick || '');
      findUser = await adminsService.getFindAdminByOtherOption(Number(userId), args.nick, args.server);

      const vkName = userId !== -1 ? (await getFullNameById(Number(userId))).name : null;

      const serverInfo = await getServerInfo(+args.server);
      if (!serverInfo) {
        await SendVK.danger(ctx, `Не удалось найти сервер с ID ${args.server}`);
        return;
      }

      if (!findUser) {
        await ctx.reply(`👽 ${vkName !== null ? `[id${userId}|${vkName}]` : `${args.nick}`} с сервера ${serverInfo.shortName} [№${args.server}] не найден в БД Arizona Admins!`);
        return;
      }
    } else {
      if (!ctx.userdata.adminUser.nick) {
        await SendVK.danger(ctx, 'У Вас не установлен никнейм в Arizona Admins!');
        return;
      }

      findUser = ctx.userdata.adminUser;
    }

    let archiveInfo = '';

    if (findUser.access <= 0) {
      const userArchive = await adminsService.findArchiveAdminByNick(findUser.vkid, findUser.server);
      if (userArchive) {
        const vkAdmin = userArchive.admin !== -1 ? await getFullNameById(userArchive.admin) : null;
        const dateFire = new Date(userArchive.ldate * 1000);
        const fireString = `${dateFire.getDate().toString().padStart(2, '0')}.${(dateFire.getMonth() + 1).toString().padStart(2, '0')}.${dateFire.getFullYear()}`;

        archiveInfo = [
          `⛔ АДМИНИСТРАТОР СНЯТ ⛔`,
          `Снял(а): [id${userArchive.admin}|${vkAdmin?.name}]`,
          `Дата снятия: ${fireString} [${Math.round(((Date.now() + 3 * 60 * 60 * 1000) / 1000 - userArchive.ldate) / 86400)} д.]`
        ].join('\n');
      }
    }

    const userServer = await serversService.getServer(findUser.server);
    if (!userServer) {
      await SendVK.danger(ctx, `Не удалось найти сервер с ID ${findUser.server}`);
      return;
    }

    const dateAssign = new Date(findUser.dateassign * 1000);
    const datePromote = new Date(findUser.promoted * 1000);
    const assignString = `${dateAssign.getDate().toString().padStart(2, '0')}.${(dateAssign.getMonth() + 1).toString().padStart(2, '0')}.${dateAssign.getFullYear()}`;
    const promoteString = `${datePromote.getDate().toString().padStart(2, '0')}.${(datePromote.getMonth() + 1).toString().padStart(2, '0')}.${datePromote.getFullYear()}`;
    let scoreInfo = JSON.parse('{"status":false}');
    if (userServer?.scores) {
      scoreInfo = JSON.parse(userServer.scores);
    }

    let inactiveString = `Нет`;

    const inactives = await adminsService.getInactiveByVkId(findUser.vkid, findUser.nick, findUser.server, 1, findUser.dateassign);
    for (const inactive of inactives) {
      const toDate = Date.now() / 1000;
      if (inactive.start < toDate && inactive.end > toDate) {
        const inDate = Math.round((inactive.end - toDate) / 86400);
        inactiveString = `${inDate > 0 ? `еще ${inDate} д.` : `до конца дня`} ⚠️`;
      }
    }

    const keyboard = new KeyboardBuilder()
      .inline()
      .callbackButton({
        label: '📖 История',
        color: 'primary',
        payload: {
          command: 'adminHistory',
          id: findUser.vkid
        }
      })
      .callbackButton({
        label: '⏱️ Онлайн',
        color: 'primary',
        payload: {
          command: 'getOnline',
          player: findUser.nick,
          server: findUser.server,
          days: "week"
        }
      })
      .row()
      .urlButton({
        label: '👤 Профиль',
        url: `https://admin.arztools.tech/user.php?id=${findUser.id}`
      });

    if (findUser.forum) {
      const memberId = findUser.forum.match(/members\/(\d+)/)?.[1];
      const project = findUser.server >= 500 ? 'rodina' : 'arizona';
      if (memberId) {
        keyboard.urlButton({
          label: '💬 Форумник',
          url: `https://forum.${project}-rp.com/members/${memberId}`
        });
      }
    }

    const adminLevel = adminsService.adminLevels[findUser.lvl] ?? 'Администратор';

    const message = [
      `🅰️ ${adminLevel} [id${findUser.vkid}|${findUser.nick}]`,
      `🌍 Сервер: ${userServer.servername} [№${findUser.server}]`,
      ``,
      `🏷️ Префикс: ${findUser.prefix}`,
      `⭐ Уровень админки: ${findUser.lvl} LVL`,
      `🎖️ Должность: ${findUser.post} [${findUser.access}]`,
      `🛌 Неактив: ${inactiveString}`,
      ``,
      `📅 Дата назначения: ${assignString} [${Math.floor((Date.now() - new Date(findUser.dateassign * 1000).getTime()) / 86400000)} д.]`,
      `📅 Последнее повышение: ${promoteString} [${Math.floor((Date.now() - new Date(findUser.promoted * 1000).getTime()) / 86400000)} д.]`,
      `⬆️ Игровая репутация: ${findUser.gamerep}`,
      `⬆️ Дополнительная репутация: ${findUser.plusrep}`,
      `⌛ Дни на этом LVL: ${Math.floor((Date.now() - new Date(findUser.promoted * 1000).getTime()) / 86400000)} из ${findUser.days}`,
      `📦 Тип назначения: ${findUser.destination}`,
      ``,
      `‼️ Выговоры: ${findUser.reprimands}`,
      `⚠️ Предупреждения: ${findUser.warns}`,
      userServer.jb > 0 ? `📜 Жалобы: ${findUser.jb}` : '',
      ``,
      scoreInfo.status === true ? `💪 Очки рейтинга: ${findUser.scores}` : '',
      ``,
      archiveInfo
    ]
      .join('\n')
      .trim();

    await ctx.send({
      message: message,
      disable_mentions: true,
      keyboard: keyboard
    });
  }
}

export default new MyInfoCommand();

import { MessageContext } from 'vk-io';
import { getServers } from '~/constants';
import { Keyboard } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import humanTiming from '~/helpers/humanTiming';
import toolsService from '~/services/tools.service';
import authService from '~/services/auth.service';
import adminsService from '~/services/admins.service';
import leadersService from '~/services/leaders.service';
import pingUser from '~/helpers/pingUser';
import { dateToHuman } from '~/helpers/dateFormatHelper';

class UserInfoCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'userinfo', description: 'Информация о пользователе' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 0,
        typeAccess: 'none',
        aliases: [],
        devOnly: true,
        category: 'Developers',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    let user = ctx.hasReplyMessage
      ? ctx.replyMessage?.senderId
      : await (async () => {
        const memberId = await getMemberId(args[0] || '');
        return memberId !== -1 ? memberId : args[0];
      })();

    if (!user || user === -1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} (vk / auth_id / discord_id / nick / reply) [сервер (опционально)]`);
      return;
    }

    const await_message = await ctx.reply('🔎 Пожалуйста, подождите...');

    let server: number | null = +args[ctx.hasReplyMessage ? 0 : 1];
    server = isNaN(server) ? null : server;

    const servers = await getServers();

    const foundUsers = await toolsService.findUsersByNick(user, server);
    if (foundUsers.length > 1) {
      const groupedUsers = new Map();
      for (const user of foundUsers) {
        const serverInfo = servers[user.server];
        const serverName = (serverInfo?.shortName ?? 'Неизвестный') + ` (${user.server})`;

        if (!groupedUsers.has(user.auth_id)) {
          groupedUsers.set(user.auth_id, {
            nick: user.nick,
            servers: []
          });
        }

        groupedUsers.get(user.auth_id).servers.push(serverName);
      }

      if (groupedUsers.size > 1) {
        const answer = ['😓 Найдено несколько похожих аккаунтов', `❔ Используйте: ${ctx.userdata.cmdOnly} [ID]`, ''];

        for (const [authId, userData] of groupedUsers) {
          answer.push(`👤 [ID: ${authId}] ${userData.nick}\n${userData.servers.join(', ')}\n`);
        }

        await await_message.editMessage({ message: answer.join('\n') });
        return;
      } else {
        user = foundUsers[0].auth_id!;
      }
    }

    const findUser = await authService.findUserV3({
      isReply: ctx.hasReplyMessage,
      user,
      server,
      isMention: (await getMemberId(args[0] || '')) !== -1
    });
    if (!findUser) {
      await await_message.editMessage({ message: '❌ Пользователь не найден в базе данных' });
      return;
    }

    const findAdmin = await adminsService.getAdminByVkId(Number(findUser.vk_id));
    const findLeader = await leadersService.getProfileByVK(Number(findUser.vk_id));

    const isCf = ctx.peerId >= 2_000_000_000;

    const message = [
      `👤 ${findUser.login ?? 'Логин не указан'} [ID: ${findUser.id}]`,
      `⌛ Регистрация: ${dateToHuman(new Date(findUser.created))}`,
      `👾 Discord: ${!findUser.ds_id ? 'Не привязан' : `${findUser.ds_name} [<@!${findUser.ds_id}> ]`}`,
      `📘 VK: ${findUser.vk_id ? await pingUser(findUser.vk_id, findUser.vk_name ?? undefined) : 'Не привязан'}`,
      `🎖️ Значки: ${findUser.badges}`,
      `🔒 Блокировка: ${findUser.ban_until !== 0 ? `ЕСТЬ (${findUser.ban_until === -1 ? 'Навсегда' : 'До ' + dateToHuman(new Date(findUser.ban_until * 1000), false)} | ${findUser.ban_reason})` : 'Нет'}`,
      `🟢 Последняя активность: ${humanTiming(findUser.updated) + ' назад '}`,
      `🏷️ Версия скрипта: ${findUser.last_tools_ver}`,
      `⌚ Наиграно с тулса: ${Math.floor(findUser.tools_usage_time / 3600)} ч.`,
      `🔥 Дней подряд с тулса: ${findUser.day_streak} (${findUser.day_streak_max} макс.)`,
      '',
      `🛜 IP (reg/last): ${isCf ? 'Скрыто/Скрыто' : (findUser.reg_ip ?? 'N/A')} / ${isCf ? 'Скрыто/Скрыто' : (findUser.last_ip ?? 'N/A')}`,
      `🛜 SN (reg/last): ${isCf ? 'Скрыто/Скрыто' : (findUser.reg_serial ?? 'N/A')} / ${isCf ? 'Скрыто/Скрыто' : (findUser.last_serial ?? 'N/A')}`,
      ''
    ];

    const keyboard = Keyboard.builder();

    keyboard.urlButton({
      label: '🗃️ AUTH',
      url: `https://auth.arztools.tech/profile?id=${findUser.id}`
    });

    if (findAdmin) {
      keyboard.urlButton({
        label: `🗃️ ADMS`,
        url: `https://admin.arztools.tech/user.php?id=${findAdmin.id}`
      });
    }

    if (findLeader) {
      keyboard.urlButton({
        label: `🗃️ LEAD`,
        url: `https://lead.arztools.tech/profile.php?id=${findLeader.id}`
      });
    }

    const toolsAuth = await toolsService.findUserByAuthId(findUser.id);
    if (toolsAuth.length > 0) {
      message.push('🔗 Привязанные аккаунты:');
      for (let i = 0; i < toolsAuth.length; i++) {
        const serverInfo = servers[toolsAuth[i].server];
        const serverName = (serverInfo?.shortName ?? 'Неизвестный') + ` (${toolsAuth[i].server})`;

        message.push(`${i + 1}) ${toolsAuth[i].nick}[${toolsAuth[i].id}] - ${toolsAuth[i].level} LVL / ${serverName}`);

        if (i === 10) {
          message.push(`И ещё ${toolsAuth.length - i} аккаунтов`);
          break;
        }
      }
    } else {
      message.push('❌ Нет привязанных аккаунтов');
    }

    await await_message.editMessage({
      message: message.join('\n'),
      disable_mentions: true,
      keyboard: keyboard.inline(true)
    });
  }
}

export default new UserInfoCommand();

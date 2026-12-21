import { APIError, getRandomId } from 'vk-io';
import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import adminsService from '~/services/admins.service';
import conferenceService from '~/services/conference.service';
import vk from '~/bots/vk';
import serversService from '~/services/servers.service';
import getAge from '~/helpers/getAge';
import pingUser from '~/helpers/pingUser';

class FireCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'fire', description: 'Исключить из бесед (Снять администратора)' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 6,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.warn(ctx, 'Недостаточно прав для выдачи доступа к регистрации');
      return;
    }

    if (ctx.userdata.adminUser.access < 6) {
      await SendVK.warn(ctx, `Недостаточно прав для выдачи доступа к регистрации`);
      return;
    }

    if (!args.length || (!ctx.hasReplyMessage && args.length < 2)) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [@упоминание / NickName / reply] [0-1] [reason]\n0 - Причина видна\n1 - Причина скрыта`);
      return;
    }

    const user = ctx.hasReplyMessage
      ? ctx.replyMessage?.senderId
      : await (async () => {
        const memberId = await getMemberId(args[0] || '');
        return memberId !== -1 ? memberId : args[0];
      })();

    const admin = await adminsService.getFindAdmin(user, Number(ctx.userdata.adminUser?.server));
    if (!admin) {
      await SendVK.danger(ctx, `Пользователь не зарегистрирован в Arizona Admins`);
      return;
    }

    if (!['1', '0'].includes(args[ctx.hasReplyMessage ? 0 : 1])) {
      await SendVK.danger(ctx, `Укажите корректный выбор скрытия причины: 0 - Причина видна, 1 - Причина скрыта`);
      return;
    }

    const isHide = args[ctx.hasReplyMessage ? 0 : 1] === '1';
    const reason = args
      .slice(ctx.hasReplyMessage ? 1 : 2)
      .join(' ')
      .trim();

    if (!reason) {
      await SendVK.danger(ctx, 'Необходимо указать причину');
      return;
    }

    if (admin.vkid === ctx.senderId) {
      await SendVK.danger(ctx, 'Вы не можете исключить самого себя');
      return;
    }

    if (admin.server !== ctx.userdata.adminUser.server) {
      await SendVK.danger(ctx, `Администратор ${admin.nick} не привязан к Вашему серверу!`);
      return;
    }

    if (ctx.userdata.adminUser.access <= admin.access) {
      await SendVK.danger(ctx, 'Нельзя снять администратора с доступом, выше или равном вашему!');
      return;
    }

    const pingFired = await pingUser(admin.vkid, admin.nick);
    const pingAdmin = await pingUser(ctx.senderId, ctx.userdata.adminUser.nick);

    const conferences = await conferenceService.getConferenceRequired(admin.server, 'kick');

    await ctx.send(`💚 Запущен процесс снятия администратора ${pingFired} (${admin.lvl}LVL)`);

    const text = [
      `👀 Администратор ${pingFired} (${admin.lvl}LVL) снят с поста администратора по причине: ${isHide ? 'Не разглашается' : reason}!`,
      `Снял: ${pingAdmin}`,
      `Исключение из этих бесед:`,
      ''
    ];

    let i = 0;
    for (const conference of conferences) {
      i++;
      const peerId = conference.peer;
      try {
        await vk.client.api.messages.removeChatUser({
          chat_id: peerId,
          member_id: admin.vkid
        });
        text.push(`${i}) Беседа "${conference.name}" [${peerId}] (Статус: ✅)`);
        await vk.client.api.messages.send({
          random_id: getRandomId(),
          peer_id: peerId + 2_000_000_000,
          message: `🤖 ${ctx.userdata.adminUser.post} [id${ctx.userdata.adminUser.vkid}|${ctx.userdata.adminUser.nick}] исключил [id${admin.vkid}|${admin.nick}] (${admin.lvl}LVL)\nПричина: ${isHide ? 'Не разглашается' : reason}`,
          disable_mentions: true
        });
      } catch (error: any) {
        if (error instanceof APIError) {
          if (error.code !== 935) {
            text.push(`${i}) Беседа "${conference.name}" [${peerId}] (Статус: ⚠️ ${error.message} [#${error.code}])`);
          }
        } else {
          text.push(`${i}) Беседа "${conference.name}" [${peerId}] (Статус: ⚠️ ${error.message})`);
        }
      }
    }

    if (conferences.length === 0) {
      text.push('- Не найдено бесед для исключения');
    }

    const pubfind = await serversService.getPublicByServer(admin.server);
    if (pubfind) {
      try {
        await vk.userBot.api.groups.removeUser({
          group_id: pubfind.public,
          user_id: admin.vkid
        });
        text.push(`\n⚜️ ${pingFired} успешно исключен из [club${pubfind.public}|админ-группы ВК]`);
      } catch (error: any) {
        if (error instanceof APIError) {
          text.push(`\n⚠️ Не удалось исключить ${pingFired} из [club${pubfind.public}|админ-группы ВК].\nПричина: ${error.message} [#${error.code}]`);
        } else {
          text.push(`\n⚠️ Не удалось исключить ${pingFired} из [club${pubfind.public}|админ-группы ВК].\nПричина: ${error.message}`);
        }
      }
    }

    text.push(`\n👾 Discord: ${admin.discord}\n🤖 Форумный аккаунт: ${admin.forum}\n👀 Форма: /makeadminoff ${admin.nick} 0\n`);

    const bac = admin.access;
    const result = await adminsService.updateAdmin(admin.id, {
      accept: 0,
      registration: 0,
      access: 0
    });

    if (result) {
      text.push(`\n❤️ Пользователь ${pingFired} успешно деактивирован\n`);
    } else {
      text.push(`\n⚠️ Возникла ошибка при деактивации пользователя ${pingFired}!\n`);
    }

    let banacc = 'Неизвестно';
    const sar: {
      [key: number]: { [key: number]: string };
    } = {
      8: { 1: 'Да', 2: 'Да', 3: 'Да', 4: 'Да', 5: 'Да', 6: 'Да' },
      10: { 1: 'Да', 2: 'Да', 3: 'Нет', 4: 'Нет', 5: 'Да', 6: 'Да' }
    };

    if (sar[admin.server] && sar[admin.server][admin.lvl]) {
      banacc = sar[admin.server][bac];
    }

    const archiveText = [
      `Ник администратора который был снят: ${admin.nick}`,
      `Возраст: ${admin.birthdate > 1000 ? getAge(new Date(admin.birthdate * 1000).toISOString().split('T')[0]) : admin.birthdate}`,
      `VK: https://vk.ru/id${admin.vkid}`,
      `Discord: ${admin.discord}`,
      `Город проживания: ${admin.city}`,
      `Ссылка на форумный аккаунт: https://${admin.forum.replace(/(http(s|):\/\/|)/, '')}`,
      `За что был снят [Полное описание причины снятия]: ${isHide ? 'Не разглашается' : reason}`,
      `Период администрирования с ${new Date(Number(admin.dateassign) * 1000).toLocaleDateString()} по ${new Date().toLocaleDateString()}`,
      `Был ли следящим фракции: [Указать фракцию]: ${admin.post}`,
      `Получал ли бан аккаунта в связи со снятием: ${banacc}`
    ];

    const archive = await adminsService.createArchive({
      server: admin.server,
      vk: admin.vkid,
      reason,
      fdate: admin.dateassign,
      ldate: Math.floor(Date.now() / 1000),
      usernick: admin.nick,
      access: bac,
      lvl: admin.lvl,
      admin: ctx.senderId,
      archive: archiveText.join('\n'),
      hide: isHide ? 1 : 0
    });

    let archiveStatus = '';
    if (archive) {
      archiveStatus = `🟢 Занесен в БД`;
    } else {
      archiveStatus = `⚠️ Ошибка при занесении в БД`;
    }

    text.push(`\n\n👥 Архив на администратора 👥\n🤖 Статус: ${archiveStatus}\n\n🐣 Обновите список адм. на форуме -> https://admin.arztools.tech/forumadm.php`);

    await ctx.send(text.join('\n'));

    await adminsService.createLog({
      server: admin.server,
      vkuser: admin.vkid,
      log: `${ctx.userdata.adminUser.post} <a href="user.php?id=${ctx.userdata.adminUser.id}">${ctx.userdata.adminUser.nick}</a> снял <a href="user.php?id=${admin.id}">${admin.nick}</a> (${admin.lvl}) по причине: ${isHide ? 'Не разглашается' : reason}`
    });
  }
}

export default new FireCommand();

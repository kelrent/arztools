import { MessageContext } from 'vk-io';
import { AdminsLevel } from '~/types';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import adminsService from '~/services/admins.service';
import pingUser from '~/helpers/pingUser';
import plural from '~/helpers/plural';
import serversService from '~/services/servers.service';

class SetWarnCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'setwarn',
        description: 'Выдать/Снять варн администратору'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 4,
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
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    if (ctx.userdata.adminUser.lvl <= 0) {
      await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      return;
    }

    const maxValues = await serversService.getViolationsLimit(ctx.userdata.adminUser.server, 'all');
    const usage_hint = `${ctx.userdata.cmdOnly} [@ping/NickName] [+1 | -1 | 0-${maxValues.warns}] [Причина]`;
    if (!args || args.length < 3) {
      await SendVK.usage(ctx, usage_hint);
      return;
    }

    const user = ctx.hasReplyMessage
      ? ctx.replyMessage?.senderId
      : await (async () => {
        const memberId = await getMemberId(args[0] || '');
        return memberId !== -1 ? memberId : args[0];
      })();
    const value = args[ctx.hasReplyMessage ? 0 : 1];
    const reason = args
      .slice(ctx.hasReplyMessage ? 1 : 2)
      .join(' ')
      .trim();

    const baseValues = ['+1', '-1', '0'];
    const numberValues = Array.from({ length: maxValues.warns + 1 }, (_, i) => i.toString());
    const allowedValues = [...new Set([...baseValues, ...numberValues])];
    if (!allowedValues.includes(value)) {
      await SendVK.danger(ctx, usage_hint);
      return;
    }

    const admin = await adminsService.getFindAdmin(user, Number(ctx.userdata.adminUser?.server));
    if (!admin) {
      await SendVK.danger(ctx, `Пользователь не зарегистрирован в Arizona Admins`);
      return;
    }

    if (ctx.userdata.adminUser.access < 8) {
      if (ctx.userdata.adminUser.access <= admin.access || admin.accept !== 1 || admin.access <= 0) {
        await SendVK.danger(ctx, 'Вы не можете изменить количество предупреждений этому пользователю!');
        return;
      }
    }

    const self_post = ctx.userdata.adminUser.post || AdminsLevel[ctx.userdata.adminUser.lvl];
    const self_ping = await pingUser(ctx.userdata.adminUser.vkid, ctx.userdata.adminUser.nick);
    const user_ping = await pingUser(admin.vkid, admin.nick);

    let new_count = admin.warns;
    let message = '';

    switch (value) {
      case '+1':
        new_count += 1;
        message = `🧑‍⚖️ ${self_post} ${self_ping} выдал(а) предупреждение администратору ${user_ping} по причине "${reason}"`;
        break;
      case '-1':
        if (admin.warns == 0) {
          await SendVK.danger(ctx, 'У пользователя нет активных предупреждений!');
          return;
        }

        new_count -= 1;
        message = `🧑‍⚖️ ${self_post} ${self_ping} снял(а) предупреждение администратору ${user_ping} по причине "${reason}"`;
        break;
      default:
        new_count = parseInt(value, 10);
        if (new_count == admin.warns) {
          await SendVK.danger(ctx, 'У пользователя в данный момент столько же предупреждений!');
          return;
        }

        const count_str = plural(new_count, 'предупреждение', 'предупреждения', 'предупреждений', true);
        message = `🧑‍⚖️ ${self_post} ${self_ping} установил(а) ${count_str} администратору ${user_ping} по причине "${reason}"`;
        break;
    }

    const success = await adminsService.setUserWarns(admin, ctx.userdata.adminUser, new_count, reason, maxValues.warns);
    if (!success) {
      await SendVK.danger(ctx, 'Не удалось обновить количество предупреждений для этого пользователя!');
      return;
    }

    const userViolations = await adminsService.getCountUserViolations(admin.id);
    const server = await serversService.getServer(ctx.userdata.adminUser.server);
    const is_jb_system_disabled = !server || server.jb <= 0;

    message += `\n`;
    if (userViolations) {
      message += `\n📊 Итоги нарушений:`;
      if (!is_jb_system_disabled) {
        message += `\nЖалобы: ${userViolations.jb}/${maxValues.jb} (было ${admin.jb}/${maxValues.jb})`;
      }

      message += `\nПредупреждения: ${userViolations.warns}/${maxValues.warns} (было ${admin.warns}/${maxValues.warns})`;
      message += `\nВыговоры: ${userViolations.reprimands}/${maxValues.reprimands} (было ${admin.reprimands}/${maxValues.reprimands})`;
    } else {
      message += '\n⚠️ Не удалось подсчитать итоги нарушений';
    }

    await ctx.send(message);
  }
}

export default new SetWarnCommand();

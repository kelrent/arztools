import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import serversService from '~/services/servers.service';

class VLimitCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'vlimit', description: 'Установить лимит наказаний (выговоры/варны/жб)' },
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
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    if (ctx.userdata.adminUser.lvl <= 0) {
      await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      return;
    }

    const server_id = ctx.userdata.adminUser.server;

    const get_usage = async () => {
      const curLimits = await serversService.getViolationsLimit(server_id, 'all');
      return [
        `${ctx.userdata.cmdOnly} [Тип (1-3)] [Лимит (2-10)]`,
        ``,
        `ℹ️ Типы наказаний:`,
        `1 - ВЫГОВОРЫ (сейчас: ${curLimits.reprimands})`,
        `2 - ПРЕДУПРЕЖДЕНИЯ (сейчас: ${curLimits.warns})`,
        `3 - ЖАЛОБЫ (сейчас: ${curLimits.jb})`,
        ``,
        `⚠️⚠️⚠️ ОБРАТИТЕ ВНИМАНИЕ: после изменения лимита, все действующие наказания этого типа будут ОБНУЛЕНЫ у администрации вашего сервера! Сохраните их, чтобы не потерять!`
      ].join('\n');
    };

    if (!args || args.length < 2) {
      await SendVK.usage(ctx, await get_usage());
      return;
    }

    let str_type: 'reprimands' | 'warns' | 'jb' | null;
    switch (args[0]) {
      case '1':
        str_type = 'reprimands';
        break;
      case '2':
        str_type = 'warns';
        break;
      case '3':
        str_type = 'jb';
        break;
      default:
        str_type = null;
        break;
    }

    const limit_arg = Number(args[1]);
    if (str_type === null || isNaN(limit_arg) || limit_arg < 2 || limit_arg > 10) {
      await SendVK.usage(ctx, await get_usage());
      return;
    }

    const newLimits = await serversService.updateViolationsLimit(server_id, str_type, limit_arg);
    await ctx.send([`🧑‍⚖️ Лимиты наказаний обновлены:`, ``, `[1] Выговоры: ${newLimits.reprimands}`, `[2] Предупреждения: ${newLimits.warns}`, `[3] Жалобы: ${newLimits.jb}`].join('\n'));
  }
}

export default new VLimitCommand();

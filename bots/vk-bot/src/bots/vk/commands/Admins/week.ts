import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import { PlayerOnlineBuilder } from '~/bots/vk/shared/playerOnline';
import { KeyboardBuilder } from 'vk-io';

class WeekCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'week', description: 'Посмотреть онлайн за текущую неделю' },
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
        logsCommand: true
      }
    });
  }

  private getCurrentMonday() {
    const date = new Date(Date.now() + 3 * 60 * 60 * 1000);
    const day = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() - day + 1);
    date.setUTCHours(0, 0, 0, 0);

    return date;
  }

  private getCurrentSunday() {
    const date = this.getCurrentMonday();
    date.setUTCDate(date.getUTCDate() + 6);
    date.setUTCHours(23, 59, 59, 999);

    return date;
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const adminUser = ctx.userdata.adminUser!;

    const player = String(args[0] ?? adminUser.nick);
    const server = Number(args[1] ?? adminUser.server);

    if (player === "undefined" || isNaN(server)) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [uid/nick (необязательно)] [server (необязательно)]`);
      return;
    }

    if (server !== adminUser.server && adminUser.access < 5) {
      await SendVK.warn(ctx, 'Вы не можете просматривать пользователей с других серверов!');
      return;
    }

    const abortKey = `${ctx.senderId}_week_cmd`;

    const message = await ctx.reply({
      message: `🔎 Подсчёт онлайна [${server.toString().padStart(2, '0')}]${player} за текущую неделю..`,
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
      nickname: player,
      server: server,
      firstDate: this.getCurrentMonday(),
      lastDate: this.getCurrentSunday(),
      abortKey: abortKey
    });

    if (!result.success) {
      await message.deleteMessage({ delete_for_all: true }).catch(() => { });
      await ctx.reply({ message: result.error });
      return;
    }

    await message.editMessage(result.data);
  }
}

export default new WeekCommand();

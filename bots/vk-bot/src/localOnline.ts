import type { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import { admins } from '~/database';

export default class LocalOnline extends BaseCommand {
  constructor(name: string) {
    super({
      data: { name, description: 'Статистика Zeno Tools на Arizona Swag' },
      beforeExecute: [],
      settings: {
        chatsId: [], access: name === 'check' ? 7 : 1, typeAccess: 'admins',
        aliases: [], devOnly: false, category: 'Admins', canUseInDirect: true,
        canUseInChats: true, cooldown: 5, disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]) {
    const nick = args[0] || ctx.userdata.adminUser?.nick;
    const week = this.data.name === 'week';
    const rows = await admins('online').select('data').where({ nick, server: 1 })
      .whereRaw(week ? 'date >= DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)' : 'date = CURDATE()');
    let seconds = 0, reports = 0, sessions = 0;
    for (const row of rows) {
      const day = JSON.parse(row.data);
      seconds += Number(day.online || 0);
      reports += Number(day.report || 0);
      sessions += Number(day.sessions || 0);
    }
    await ctx.send(rows.length
      ? `Arizona Swag · ${nick} · ${week ? 'с понедельника' : 'сегодня'}\nВ игре с Zeno Tools: ${Math.floor(seconds/60)} мин.\nВходов: ${sessions}\nРепортов: ${reports}`
      : 'За этот период в Zeno Tools нет данных.');
  }
}

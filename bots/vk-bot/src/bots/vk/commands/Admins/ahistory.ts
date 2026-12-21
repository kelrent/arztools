import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import adminsService from '~/services/admins.service';

class AHistoryCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'ahistory',
        description: 'Список повышений/снятий/назначений за текущую неделю'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 3,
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

  formatDate(date: Date): string {
    return date.toLocaleDateString('ru-RU');
  }

  formatLog(date: Date): string {
    return date.toLocaleString('ru-RU');
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    if (ctx.userdata.adminUser.lvl <= 0) {
      await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      return;
    }

    const monday = new Date();
    monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - monday.getDay() + 1);

    const nextMonday = new Date(monday);
    nextMonday.setDate(monday.getDate() + 7);
    nextMonday.setSeconds(nextMonday.getSeconds() - 1);

    const logTypes = [
      { emoji: '🐣', label: 'Поставленные', query: '%зарегистрировался%' },
      { emoji: '🥁', label: 'Повышенные', query: '%/uplvl%' },
      { emoji: '🥶', label: 'Снятые', query: ['%0LVL%', '%снял <a%'] }
    ];
    for (const logType of logTypes) {
      let text = `${logType.emoji} ${logType.label} c ${this.formatDate(monday)} по ${this.formatDate(nextMonday)} [`;

      const logs = await adminsService.getLogsInFilter(ctx.userdata.adminUser.server, logType.query, monday.getTime() / 1000);

      text += `${logs.length}]

`;

      let messageCount = 0;

      for (const log of logs) {
        messageCount++;

        const regExp = /<a href="user\.php\?id=\d+">([A-zА-я0-9]+)(\s+|)<\/a>/gi;
        const stringRegex = log.log.replace(regExp, '$1');

        text += `${this.formatLog(new Date(log.time * 1000))} | ${stringRegex}\n`;
        if (text.split('\n').length >= 35) {
          await ctx.send({ message: text, disable_mentions: true });
          text = `${this.formatLog(new Date(log.time * 1000))} | ${stringRegex}\n`;
        }
      }

      if (messageCount === 0) {
        text += `- За текущую неделю никто не был ${logType.label.toLowerCase()}`;
      }

      await ctx.send({ message: text, disable_mentions: true });
    }
  }
}

export default new AHistoryCommand();

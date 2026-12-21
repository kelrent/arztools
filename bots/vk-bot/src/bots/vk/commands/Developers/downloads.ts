import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import plural from '~/helpers/plural';
import logger from '~/logger';
import toolsService from '~/services/tools.service';
import { dateToHuman } from '~/helpers/dateFormatHelper';

class DownloadsCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'downloads',
        description: 'Статистика скачиваний Arizona Tools'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: true,
        category: 'Developers',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const [p1, p2] = args;
    let invalid = false;
    let allTime = false;
    let date1: number | string = 0;
    let date2: number | string = 0;

    if (!p1) {
      invalid = true;
    } else if (this.validateDate(p1, 'MM/DD/YYYY')) {
      date1 = this.convertToTimestamp(p1);
      date2 = p2 ? (this.validateDate(p2, 'MM/DD/YYYY') ? this.convertToTimestamp(p2) : 0) : date1 + 86400;
    } else {
      date2 = Date.now();
      switch (p1.toLowerCase()) {
        case 'all':
          allTime = true;
          break;
        case 'day':
          date1 = Date.now() - 86400 * 1000;
          break;
        case 'week':
          date1 = Date.now() - 7 * 86400 * 1000;
          break;
        case 'month':
          date1 = Date.now() - 30 * 86400 * 1000;
          break;
        case 'year':
          date1 = Date.now() - 365 * 86400 * 1000;
          break;
        default:
          invalid = true;
          break;
      }
    }

    if (invalid) {
      await this.sendUsageExample(ctx);
      return;
    }

    const formattedDate1 = dateToHuman(new Date(Math.min(date1, date2)));
    const formattedDate2 = dateToHuman(new Date(Math.max(date1, date2)));

    const answer: string[] = ['📊 Статистика скачиваний Arizona Tools:'];
    if (allTime) {
      answer.push('Период: за всё время');
    } else {
      answer.push(`Период с: ${formattedDate1}`);
      answer.push(`Период по: ${formattedDate2}`);
    }

    const platforms = {
      'Аризона (Автоустановка)': 'arizona_exe',
      'Аризона (Ручная установка)': 'arizona_zip',
      'Мобайл (Автоустановка)': 'arizona_mobile_apk',
      'Мобайл (Ручная установка)': 'arizona_mobile_zip',
      'Родина (Автоустановка)': 'rodina_exe',
      'Родина (Ручная установка)': 'rodina_zip',
      'Arizona V (Автоустановка)': 'five_exe'
    };

    for (const [platformName, platformKey] of Object.entries(platforms)) {
      const [allDownloads, uniqueDownloads] = await toolsService.fetchPlatformStats(platformKey, date1, date2, allTime);
      const countStr = plural(Number(allDownloads), 'загрузка', 'загрузки', 'загрузок', true);
      answer.push(`💎 ${platformName}: ${countStr} (уникальных: ${uniqueDownloads})`);
    }

    await ctx.send(answer.join('\n'));
  }

  private validateDate(date: string, format: string = 'YYYY-MM-DD HH:mm:ss'): boolean {
    const regexPatterns: { [key: string]: RegExp } = {
      'YYYY-MM-DD HH:mm:ss': /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/,
      'YYYY-MM-DD': /^\d{4}-\d{2}-\d{2}$/,
      'MM/DD/YYYY': /^\d{2}\/\d{2}\/\d{4}$/
    };

    if (regexPatterns[format]) {
      if (!regexPatterns[format].test(date)) {
        return false;
      }
    } else {
      logger.warn(`Формат "${format}" не распознан, по умолчанию выполняется проверка Date.parse.`);
    }

    const parsedDate = new Date(date);
    return !isNaN(parsedDate.getTime()) && parsedDate.toISOString().startsWith(date.split(' ')[0]);
  }

  private convertToTimestamp(date: string): number {
    return Date.parse(date);
  }

  private async sendUsageExample(ctx: MessageContext): Promise<void> {
    const usageMessage = [
      '❔ Используйте: /downloads [период]',
      '',
      '💡 Примеры:',
      '/downloads day - Статистика за день',
      '/downloads week - Статистика за неделю',
      '/downloads month - Статистика за месяц',
      '/downloads year - Статистика за год',
      '/downloads all - Статистика за всё время',
      '/downloads 07.02.2024 - Статистика за определённую дату',
      '/downloads 07.02.2024 14.02.2024 - Статистика в период двух дат'
    ].join('\n');

    await ctx.reply(usageMessage);
  }
}

export default new DownloadsCommand();

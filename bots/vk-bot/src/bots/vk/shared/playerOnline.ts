import logger from '~/logger';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { KeyboardBuilder } from 'vk-io';
import { getServerInfo } from '~/constants';
import getUserOnline from '~/helpers/getUserOnline';
import getRussianDayOfWeek from '~/helpers/getRussianDayOfWeek';
import parseDate from '~/helpers/parseDate';
import plural from '~/helpers/plural';

import { ProgressCallback } from '~/logs-parser';
import { dateToHuman, secondsToTime } from '~/helpers/dateFormatHelper';
import generateHashFromString from '~/helpers/generateHashFromString';
import { SITES_DIR } from '~/envs';

export interface PlayerOnlineOptions {
  nickname: string;
  server: number;
  firstDate: Date;
  lastDate: Date;
  showAdminLevel?: boolean;
  adminLevel?: number;
  abortKey?: string;
}

interface PlayerOnlineResultSuccess {
  success: true;
  data: {
    message: string;
    keyboard?: KeyboardBuilder;
  };
  fileId?: string;
}

interface PlayerOnlineResultError {
  success: false;
  error: string;
}

export type PlayerOnlineResult = PlayerOnlineResultSuccess | PlayerOnlineResultError;

export class PlayerOnlineBuilder {
  private readonly ONLINE_DIR = path.join(SITES_DIR, 'storage.arztools.tech', 'tech', 'online');

  private generateFileHash(nickname: string, server: number, firstDate: Date, lastDate: Date): string {
    const timestamp = Date.now();
    const hashString = `${nickname.toLowerCase()}_${server}_${firstDate.toISOString()}_${lastDate.toISOString()}_${timestamp}`;
    const hash = generateHashFromString(hashString);
    return hash.substring(0, 32);
  }

  private async saveToFile(nickname: string, server: number, firstDate: Date, lastDate: Date, data: any): Promise<string> {
    const fileId = this.generateFileHash(nickname, server, firstDate, lastDate);
    const fileName = `${fileId}.json`;
    const filePath = path.join(this.ONLINE_DIR, fileName);

    try {
      await fs.mkdir(this.ONLINE_DIR, { recursive: true });

      const days = [];
      let allOnline = 0;
      let allReport = 0;
      let allBan = 0;
      let allJail = 0;
      let allWarn = 0;
      let allKick = 0;
      let allAdminCoin = 0;
      let allUnban = 0;
      let allMute = 0;
      let allRepMute = 0;
      let allAo = 0;
      let allPm = 0;
      let allRe = 0;

      for (const date in data) {
        if (Object.prototype.hasOwnProperty.call(data, date)) {
          const dateData = data[date];
          const russianDay = getRussianDayOfWeek(new Date(parseDate(date)), false);
          days.push({
            day: date,
            online: dateData.online,
            report: dateData.report,
            weekday: russianDay
          });
          allOnline += dateData.online;
          allReport += dateData.report;
          allBan += dateData.ban;
          allJail += dateData.jail;
          allWarn += dateData.warn;
          allKick += dateData.kick;
          allAdminCoin += dateData.azp;
          allUnban += dateData.unban;
          allMute += dateData.mute;
          allRepMute += dateData.repmute;
          allAo += dateData.ao_chat;
          allPm += dateData.pm;
          allRe += dateData.recon;
        }
      }

      const daysCount = Math.round((+lastDate - +firstDate) / 1000 / 60 / 60 / 24);

      const jsonData = {
        nickname,
        server,
        firstDate: firstDate.toISOString(),
        lastDate: lastDate.toISOString(),
        daysCount,
        summary: {
          online: allOnline,
          reports: allReport,
          bans: allBan,
          jails: allJail,
          warns: allWarn,
          kicks: allKick,
          azps: allAdminCoin,
          unbans: allUnban,
          mutes: allMute,
          repmutes: allRepMute,
          aos: allAo,
          pms: allPm,
          recons: allRe
        },
        days
      };

      await fs.writeFile(filePath, JSON.stringify(jsonData, null, 2), 'utf-8');

      logger.success(`Создан новый отчёт онлайна: ${filePath}`);
      return fileId;
    } catch (e: any) {
      logger.error('Ошибка сохранения файла онлайна:', e);
      throw new Error(`Не удалось сохранить файл: ${e.message}`);
    }
  }

  private async getOnlineData(nickname: string, server: number, firstDate: Date, lastDate: Date, progressCallback?: ProgressCallback, abortKey?: string) {
    try {
      if (server >= 2000) {
        if (process.env.ZENO_LOCAL) throw new Error('Доступен только Arizona Swag');
        const { default: ArizonaVApi } = await import('~/structures/ArizonaVApi');
        const infoOnline = await ArizonaVApi.getOnlineAdmins(nickname, server, firstDate, lastDate);
        return { success: true, data: infoOnline };
      } else {
        const getInfo = await getUserOnline(nickname, server, firstDate, lastDate, progressCallback, abortKey);
        if (!getInfo) {
          throw new Error('Неизвестная ошибка');
        }

        return { success: true, data: getInfo };
      }
    } catch (e: any) {
      if (e.message === 'canceled') {
        return { success: false, error: 'ℹ️ Операция была отменена пользователем' };
      }

      logger.error(e);

      let reason = 'высокая нагрузка или логи не работают';
      if (e.code === 'ECONNRESET' || e.message?.includes('ECONNRESET')) {
        reason = 'соединение прервано';
      } else if (e.message?.includes('429') || e.message?.includes('too many requests')) {
        reason = 'высокая активность запросов, попробуйте через несколько минут';
      } else if (e.message?.includes('504') || e.message?.includes('timeout')) {
        reason = 'таймаут запроса';
      } else if (e.message) {
        reason = e.message;
      }

      const url = (e as any).url || 'неизвестен';
      return {
        success: false,
        error: `⚠️ | Не удалось получить онлайн пользователя ${nickname} [Сервер: ${server}], попробуйте ещё раз позже\n\nПричина: ${reason}\n\nURL запроса на котором произошла ошибка: ${url}`
      };
    }
  }

  private formatArizonaVOnline(nickname: string, serverName: string, data: any) {
    const days = data.data.length;
    const allOnline = data.data.reduce((acc: number, cur: any) => acc + cur.online * 60, 0);
    const numWord = plural(days, 'день', 'дня', 'дней');

    const allString: Array<string> = [];
    const allOnlines: Array<string> = [];

    allString.push(`📊 Активность ${nickname} | ${serverName}`);
    allString.push('');
    allString.push(`⌚ Онлайн за ${days} ${numWord}: ${secondsToTime(allOnline)} (~${(allOnline / 3600 / days).toFixed(1)} час./день)`);
    allString.push('');
    allString.push('➖ Детальная статистика онлайна ➖');

    if (days > 31) {
      allOnlines.push('Недоступно для такого длительного промежутка времени');
    } else {
      for (const date of data.data) {
        const russianDay = getRussianDayOfWeek(new Date(date.created_at), false);
        allOnlines.push(`${dateToHuman(new Date(date.created_at), false)} (${russianDay}) → ${secondsToTime(date.online * 60)}`);
      }
    }

    allString.push(...allOnlines);
    return allString.join('\n');
  }

  private formatSAMPOnline(nickname: string, server: number, serverName: string, data: any, firstDate: Date, lastDate: Date, showAdminLevel: boolean, adminLevel: number | undefined) {
    const daysCount = Math.round((+lastDate - +firstDate) / 1000 / 60 / 60 / 24);
    const numWord = plural(daysCount, 'день', 'дня', 'дней');

    const allString: Array<string> = [];
    const stringOnline: Array<string> = [];

    let allOnline = 0;
    let allReport = 0;
    let allBan = 0;
    let allJail = 0;
    let allWarn = 0;
    let allKick = 0;
    let allAdminCoin = 0;
    let allUnban = 0;
    let allMute = 0;
    let allRepMute = 0;
    let allAo = 0;
    let allPm = 0;
    let allRe = 0;

    const isShowDetailedStatistics = daysCount <= 31;

    for (const date in data) {
      if (Object.prototype.hasOwnProperty.call(data, date)) {
        const dateData = data[date];
        const russianDay = getRussianDayOfWeek(new Date(parseDate(date)), false);

        allOnline += dateData.online;
        allReport += dateData.report;
        allBan += dateData.ban;
        allJail += dateData.jail;
        allWarn += dateData.warn;
        allKick += dateData.kick;
        allAdminCoin += dateData.azp;
        allUnban += dateData.unban;
        allMute += dateData.mute;
        allRepMute += dateData.repmute;
        allAo += dateData.ao_chat;
        allPm += dateData.pm;
        allRe += dateData.recon;

        if (isShowDetailedStatistics) {
          stringOnline.push(`${date} (${russianDay}) → ${secondsToTime(dateData.online)} + ${dateData.report} отв.`);
        }
      }
    }

    if (!isShowDetailedStatistics) {
      stringOnline.push('Статистика за такой длительный период доступна только через сайт (кнопка ниже)');
    }

    const title = showAdminLevel && adminLevel ? `📊 Активность ${nickname} [${adminLevel} LVL] | ${serverName}` : `📊 Активность ${nickname} | ${serverName}`;

    allString.push(title);
    allString.push('');
    allString.push(`⌚ Онлайн за ${daysCount} ${numWord}: ${secondsToTime(allOnline)} (~${(allOnline / 3600 / daysCount).toFixed(1)} час./день)`);
    allString.push(`💬 Репорт за ${daysCount} ${numWord}: ${allReport} ответов (~${(allReport / daysCount).toFixed(1)} отв./день)`);
    allString.push('');
    allString.push('➖ Детальная статистика ➖');
    allString.push(stringOnline.join('\n'));
    allString.push('');
    allString.push(`⛔ Выдано банов / разбанов: ${allBan} / ${allUnban}`);
    allString.push(`⏱️ Выдано деморганов: ${allJail}`);
    allString.push(`🛡 Выдано варнов: ${allWarn}`);
    allString.push(`🚪 Кикнуто игроков: ${allKick}`);
    allString.push(`🤐 Выдано мутов: ${allMute}`);
    allString.push(`🤫 Заблокировано репортов: ${allRepMute}`);
    allString.push(`📢 Сообщений в /ao: ${allAo}`);
    allString.push(`🗣️ Сообщений в /pm: ${allPm}`);
    allString.push(`🔍 Слежек за игроками: ${allRe}`);

    if (server < 500) {
      allString.push(`💚 Получено благодарностей: ${allAdminCoin}`);
    }

    return allString.join('\n');
  }

  private createKeyboard(fileId: string): KeyboardBuilder {
    const keyboard = new KeyboardBuilder().inline();

    keyboard.urlButton({
      label: '👀 Посмотреть на сайте',
      url: `https://api.arztools.tech/tech/online?id=${fileId}`
    });

    return keyboard;
  }

  async build(options: PlayerOnlineOptions, progressCallback?: ProgressCallback): Promise<PlayerOnlineResult> {
    const { nickname, server, firstDate, lastDate, showAdminLevel = false, adminLevel, abortKey } = options;

    const onlineDataResult = await this.getOnlineData(nickname, server, firstDate, lastDate, progressCallback, abortKey);
    if (!onlineDataResult.success) {
      return { success: false, error: onlineDataResult.error! };
    }

    const data = onlineDataResult.data;
    if (!data) {
      return { success: false, error: '⚠️ Не удалось получить данные, попробуйте позже' };
    }

    const serverInfo = await getServerInfo(server);
    if (!serverInfo) {
      return { success: false, error: `⚠️ Не удалось получить данные о сервере (№${server}), попробуйте позже` };
    }

    let message: string;
    let fileId: string | undefined;
    let keyboard: KeyboardBuilder | undefined;

    if (server >= 2000) {
      if (!data.success || !data.data || !data.data.length) {
        return {
          success: false,
          error: `Пользователь ${nickname} [${serverInfo.name}] не был в игре в выбранные даты`
        };
      }

      message = this.formatArizonaVOnline(nickname, serverInfo.name, data);
    } else {
      fileId = await this.saveToFile(nickname, server, firstDate, lastDate, data);
      message = this.formatSAMPOnline(nickname, server, serverInfo.name, data, firstDate, lastDate, showAdminLevel, adminLevel);
      keyboard = this.createKeyboard(fileId);
    }

    return {
      success: true,
      data: {
        message,
        keyboard
      },
      fileId
    };
  }
}

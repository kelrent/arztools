import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import { getServerInfo } from '~/constants';
import { KeyboardBuilder } from 'vk-io';
import { createLogsParser } from '~/logs-parser';
import isValidDate from '~/helpers/isValidDate';
import logger from '~/logger';
import parseDate from '~/helpers/parseDate';
import chunkToLine from '~/helpers/chunkToLine';
import { dateToHuman } from '~/helpers/dateFormatHelper';

interface CheckDatesResultSuccess {
  success: true;
  data: {
    dateMin: Date;
    dateMax: Date;
    daysCount: number;
  };
}

interface CheckDatesResultError {
  success: false;
  error: string;
}

export type CheckDatesResult = CheckDatesResultSuccess | CheckDatesResultError;

type ParsedPlayers = Record<
  string,
  {
    is_reg: boolean;
    has_ban: boolean;
    ban_reason: string;
    online: number;
    donate: number;
    nickname: string;
    uid?: number;
    is_admin: boolean;
  }
>;

class IPLogCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'iplog', description: 'Получить все входы с IP адреса или подсети' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: ['iplog+'],
        devOnly: false,
        category: 'Tech',
        typeAccess: 'tech',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 1
      }
    });
  }

  private readonly ipRegex = /^(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)){1,2}(\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d|\*)){0,2}$/;
  private readonly maxDaysRange = 60;

  private parseDates(dateMin?: string, dateMax?: string): CheckDatesResult {
    dateMin = dateMin?.replace(/,/g, '.');
    dateMax = dateMax?.replace(/,/g, '.');

    const data: CheckDatesResultSuccess['data'] = {
      dateMin: new Date(),
      dateMax: new Date(),
      daysCount: 0
    };

    if (dateMin) {
      if (!isValidDate(dateMin)) {
        return { success: false, error: 'Формат начальной даты указан неверно! (ДД.ММ.ГГГГ)' };
      }

      data.dateMin = new Date(parseDate(dateMin!) + ' 03:00:00');
      data.dateMin.setUTCHours(0, 0, 0, 0);
    }

    if (dateMax) {
      if (!isValidDate(dateMax)) {
        return { success: false, error: 'Формат конечной даты указан неверно! (ДД.ММ.ГГГГ)' };
      }

      data.dateMax = new Date(parseDate(dateMax!) + ' 03:00:00');
      data.dateMax.setUTCHours(23, 59, 59, 999);
    }

    const daysCount = Math.round((data.dateMax.getTime() - data.dateMin.getTime()) / 1000 / 60 / 60 / 24);
    if (daysCount < 0) {
      return { success: false, error: 'Конечная дата не может быть раньше начальной!' };
    }

    if (daysCount >= this.maxDaysRange + 1) {
      return { success: false, error: `Укажите не более ${this.maxDaysRange} дней для проверки!` };
    }

    data.daysCount = daysCount;

    return { success: true, data };
  }

  private playedHours(seconds: number): string {
    const s = +seconds;
    if (!isNaN(s)) {
      return s >= 3600 ? `${Math.floor(s / 3600)} ч.` : `${Math.floor(s / 60)} мин.`;
    }

    return '-';
  }

  private matchIp(mask: string, ip: string): boolean {
    const m = mask.split(".");
    const p = ip.split(".");

    if (m.length !== 4 || p.length !== 4) {
      return false;
    }

    for (let i = 0; i < 4; i++) {
      if (m[i] !== "*" && m[i] !== p[i]) return false;
    }

    return true;
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const search = String(args[0]);
    const server = Number(args[1]);
    const dateMin = args[2];
    const dateMax = args[3];

    if (isNaN(server) || !this.ipRegex.test(search) || !dateMin || !dateMax) {
      await SendVK.usage(
        ctx,
        `${ctx.userdata.cmdOnly} [ip/mask] [server] [dd.mm.yyyy (min)] [dd.mm.yyyy (max)]\n\n💡 Примеры:\nПолный IP: 192.168.0.1\nМаска: 192.168.0.* или 192.168.*.*\n\n💰 /iplog+ - Тоже самое, но ещё показывает количество донатов на сайте`
      );
      return;
    }

    if (isServerNumberInvalid(server, true, true, true)) {
      await SendVK.danger(ctx, 'Номер сервера указан неверно!');
      return;
    }

    const techUser = ctx.userdata.techUser!;
    if (techUser.access <= 3 && server !== techUser.server) {
      await SendVK.danger(ctx, 'Ваш уровень доступа не позволяет использовать эту команду на других серверах!');
      return;
    }

    const serverInfo = await getServerInfo(server);
    if (!serverInfo) {
      await SendVK.danger(ctx, `Сервера с ID ${server} не существует!`);
      return;
    }

    const checkDatesResult = this.parseDates(dateMin, dateMax);
    if (!checkDatesResult.success) {
      await SendVK.danger(ctx, checkDatesResult.error);
      return;
    }

    if (server >= 500 && search.includes('*')) {
      await SendVK.danger(ctx, 'Поиск по маске не доступен на Rodina RP!');
      return;
    }

    const abortKey = `${ctx.senderId}_iplog_cmd`;

    const message = await ctx.send({
      message: `🔎 Поиск совпадений с IP ${search} в период с ${dateToHuman(checkDatesResult.data.dateMin, false)} по ${dateToHuman(checkDatesResult.data.dateMax, false)}`,
      keyboard: new KeyboardBuilder().inline().callbackButton({
        label: 'Отменить операцию',
        color: 'negative',
        payload: {
          command: 'abort',
          key: abortKey
        }
      })
    });

    const parser = createLogsParser(server);
    const result = await parser
      .getLogs({
        server,
        ip: search,
        limit: 1000,
        min_period: checkDatesResult.data.dateMin,
        max_period: checkDatesResult.data.dateMax,
        type: ['disconnect', 'register', 'web_donate', 'donate_payment_give', 'ban', 'banip', 'unban'],
        sort: 'desc',
        auto_next_page: true,
        abortKey
      })
      .catch(async (e) => {
        if (e.message === 'canceled') {
          await message.editMessage({ message: `ℹ️ Операция была отменена пользователем` });
          return null;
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
        await message.editMessage({
          message: `⚠️ | Не удалось получить данные об IP ${search} [Сервер: ${server}], попробуйте ещё раз позже\n\nПричина: ${reason}\n\nURL запроса на котором произошла ошибка: ${url}`
        });
        return null;
      });

    if (!result) {
      return;
    }

    const players: ParsedPlayers = {};

    for (const log of result.logs) {
      const logData = log.data.find((v) => {
        if (!v.nickname || !v.ip) {
          return false;
        }

        if (/^Player_[a-f0-9]{12}$/i.test(v.nickname)) {
          return false;
        }

        if (!this.matchIp(search, v.ip.lastIp) && !this.matchIp(search, v.ip.regIp)) {
          return false;
        }

        return true;
      });

      if (!logData) {
        continue;
      }

      if (!players[logData.nickname]) {
        players[logData.nickname] = {
          is_reg: false,
          has_ban: false,
          ban_reason: '',
          online: 0,
          donate: 0,
          nickname: logData.nickname,
          uid: logData.parsed_data.uid,
          is_admin: false
        };
      }

      const player = players[logData.nickname];
      const logRaw = log.raw.toLowerCase();

      player.is_admin = Boolean(logData.parsed_data.admlvl);

      if (logRaw.includes('зарегистрировался')) {
        player.is_reg = true;
      }

      if (log.data.length > 1 && logData.nickname === log.data[1].nickname) {
        if (logRaw.includes('забанил игрока')) {
          let banReason = '';
          const reasonMatch = logRaw.match(/причина: (.+)/i);
          if (reasonMatch) {
            banReason = reasonMatch[1].trim();
          }

          player.has_ban = true;
          player.ban_reason = banReason;
        }

        if (logRaw.includes('разбанил игрока') && player.has_ban) {
          player.has_ban = false;
          player.ban_reason = '';
        }
      }

      if (logRaw.includes('order')) {
        player.donate += 1;
      }

      const session = log.raw.match(/время\s+(сессии|игры):\s+(\d+):(\d+):(\d+)/);
      if (session) {
        const [, , sessionHours, sessionMinutes, sessionSeconds] = session.map(Number);
        const sessionInSeconds = sessionHours * 3600 + sessionMinutes * 60 + sessionSeconds;
        player.online += sessionInSeconds;
      }
    }

    const text: string[] = [`📡 Входы с IP: ${search}`, `🌐 Сервер: ${serverInfo.name} (${server})`, `📅 Период: ${dateMin} - ${dateMax} (${checkDatesResult.data.daysCount} дн.)`, ``];

    for (const player of Object.values(players).sort((a, b) => b.online - a.online)) {
      const uid = player.uid ? ` [${player.uid}]` : '';
      const icon = player.has_ban ? '⛔' : (player.is_admin ? '🅰️' : (player.is_reg ? '✳️' : '⏺️'));
      const donateInfo = ctx.userdata.cmdOnly === '/iplog+' ? ` | Донатов: ${player.donate}` : '';
      const banInfo = player.has_ban ? ` | В бане за «${player.ban_reason}»` : '';

      text.push(`${icon} ${player.nickname}${uid} | Отыграно: ${this.playedHours(player.online)}${donateInfo}${banInfo}`);
    }

    text.push(`\n\n✳️ = Регистрация | ⏺️ = Входы\n⛔ = В бане | 🅰️ = Админ`);

    await message.deleteMessage({ delete_for_all: true }).catch(() => { });

    chunkToLine(text.join('\n'), 20).forEach(async (chunk) => {
      await ctx.send({ message: chunk });
    });
  }
}

export default new IPLogCommand();

import { MessageContext } from 'vk-io';
import { getServerInfo } from '~/constants';
import { createLogsParser } from '~/logs-parser';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getRussianDayOfWeek from '~/helpers/getRussianDayOfWeek';
import parseDate from '~/helpers/parseDate';
import { KeyboardBuilder } from 'vk-io';
import calculateUserInfo from '~/helpers/calculateUserInfo';
import logger from '~/logger';
import { secondsToTime } from '~/helpers/dateFormatHelper';

class CheckCommands extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'check',
        description: 'Техническая информация о пользователе'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 7,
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

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const [nick, server] = args;
    if (!nick || !server || isNaN(Number(server))) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [nick] [server]`);
      return;
    }

    const parser = createLogsParser(+server);

    const lastDate = new Date();
    const firstDate = new Date();
    firstDate.setHours(0 + (process.env.NODE_ENV === 'development' ? 7 : 4), 0, 0, 0);
    firstDate.setDate(firstDate.getDate() - 30);

    const arrayLogs: Array<string> = [];
    const IPCount: Record<string, number> = {};

    const serverInfo = await getServerInfo(+server);
    if (!serverInfo) {
      await SendVK.warn(ctx, 'Неизвестный номер сервера!');
      return;
    }

    const abortKey = `${ctx.senderId}_check_cmd`;

    const message = await ctx.send({
      message: `🔎 Получение информации по пользователю ${nick} с сервера ${serverInfo.name}..`,
      keyboard: new KeyboardBuilder().inline().callbackButton({
        label: 'Отменить операцию',
        color: 'negative',
        payload: {
          command: 'abort',
          key: abortKey
        }
      })
    });

    const result = await parser
      .getLogs({
        server: +server,
        player: nick,
        limit: 1000,
        sort: 'desc',
        auto_next_page: true,
        min_period: firstDate,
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

        await message.editMessage({
          message: `⚠️ | Не удалось получить информацию из логов по пользователю ${nick} с сервера ${serverInfo.name}\n\nПричина: ${reason}`
        });
        return null;
      });

    if (!result) {
      return;
    }

    let admlvl: number = -1;
    let uid: number = -1;
    let money: number = -1;
    let bank: number = -1;
    let az: number = -1;
    let vccoin: number = -1;
    let nickname: string = '';
    let allGiveAdmin = 0;
    let allTakeAdmin = 0;
    let allAo = 0;
    let allPm = 0;
    let allZalogRefusal: number = 0;
    let allZalogApprove: number = 0;
    let allDmgTalonsGive: number = 0;
    let allMuteTalonsGive: number = 0;
    let allJailTalonsGive: number = 0;
    let allWarnTalonsGive: number = 0;
    let allRecons: number = 0;
    let allMakeleaders: number = 0;

    for (const log of result.logs) {
      const nl = log.data.find((v) => v.nickname === nick);
      if (!nl) {
        continue;
      }

      if (nl.nickname && nickname === '') {
        nickname = nl.nickname;
      }

      if (+server < 500) {
        admlvl = (admlvl === -1 && nl.parsed_data.admlvl) ? nl.parsed_data.admlvl : admlvl;
        uid = (uid === -1 && nl.parsed_data.uid) ? nl.parsed_data.uid : uid;
        money = (money === -1 && nl.parsed_data.money) ? nl.parsed_data.money : money;
        bank = (bank === -1 && nl.parsed_data.bank) ? nl.parsed_data.bank : bank;
        az = (az === -1 && nl.parsed_data.az) ? nl.parsed_data.az : az;
        vccoin = (vccoin === -1 && nl.parsed_data.vccoin) ? nl.parsed_data.vccoin : vccoin;
      }

      if (log.type == 'makeadmin') {
        if (log.raw.indexOf('0 уровень') !== -1) {
          allTakeAdmin++;
        } else {
          allGiveAdmin++;
        }
      }

      const ip = nl.ip;

      if (log.type == 'login') {
        if (ip.lastIp in IPCount) {
          IPCount[ip.lastIp]++;
        } else {
          IPCount[ip.lastIp] = 1;
        }
      }

      if (log.type == 'ao_chat') {
        allAo++;
      }

      if (log.type == 'pm') {
        allPm++;
      }

      if (log.type == 'deposit_unban_refusal') {
        allZalogRefusal++;
      }

      if (log.type == 'deposit_unban_approve') {
        allZalogApprove++;
      }

      if (log.type == 'talon_anti_demoragn_add') {
        allDmgTalonsGive++;
      }

      if (log.type == 'talon_anti_mute_add') {
        allMuteTalonsGive++;
      }

      if (log.type == 'talon_anti_jail_add') {
        allJailTalonsGive++;
      }

      if (log.type == 'anti_warn_add') {
        allWarnTalonsGive++;
      }

      if (log.type == 'recon') {
        allRecons++;
      }

      if (log.type == 'makeleader' || log.type == 'private_fraction_makeleader') {
        allMakeleaders++;
      }

      arrayLogs.push(log.date + ' ' + log.raw + ` [R-IP: ${ip.regIp} | L-IP: ${ip.lastIp}]`);
    }

    const allString: Array<string> = [];
    const stringOnline: Array<string> = [];

    let allOnline: number = 0;
    let weekOnline: number = 0;
    let allReport: number = 0;
    let weekReport: number = 0;
    let allBan: number = 0;
    let allWarn: number = 0;
    let allJail: number = 0;
    let allKick: number = 0;
    let allUnban: number = 0;
    let allMute: number = 0;
    let allRepMute: number = 0;

    const getOnline = calculateUserInfo(result.logs, firstDate, lastDate);
    const dateKeys = Object.keys(getOnline).slice(-7);

    for (const weekdate of dateKeys) {
      if (Object.prototype.hasOwnProperty.call(getOnline, weekdate)) {
        const dateData = getOnline[weekdate];
        const russianDay = getRussianDayOfWeek(new Date(parseDate(weekdate)), false);

        weekOnline += dateData.online;
        weekReport += dateData.report;
        stringOnline.push(`${weekdate} (${russianDay}) → ${secondsToTime(dateData.online)} + ${dateData.report} отв.`);
      }
    }

    for (const date in getOnline) {
      const dateData = getOnline[date];

      allOnline += dateData.online;
      allReport += dateData.report;
      allBan += dateData.ban;
      allWarn += dateData.warn;
      allKick += dateData.kick;
      allJail += dateData.jail;
      allUnban += dateData.unban;
      allMute += dateData.mute;
      allRepMute += dateData.repmute;
    }

    const IPString: Array<string> = [];

    for (const i in IPCount) {
      IPString.push(`${i} → ${IPCount[i]} заходов${result.player?.ip.lastIp == i ? ' → последний' : ''}`);
    }
    if (+server >= 500) {
      allString.push(`📊 Информация о ${nickname} | ${serverInfo.name}`);
    } else {
      allString.push(`📊 Информация о ${nickname} [ID: ${uid} | ${admlvl} LVL] | ${serverInfo.name}`);
    }

    allString.push('');
    allString.push(`⌚ Онлайн за 7 дней: ${secondsToTime(weekOnline)} (~${(weekOnline / 3600 / 7).toFixed(1)} час./день)`);
    allString.push(`💬 Репорт за 7 дней: ${weekReport} ответов (~${(weekReport / 7).toFixed(1)} отв./день)`);
    allString.push('');
    allString.push('➖ Недельная статистика ➖');
    allString.push(stringOnline.join('\n'));
    allString.push('');
    allString.push('➖ Месячная статистика ➖');
    allString.push(`🕐 Отыграно часов: ${secondsToTime(allOnline)}`);
    allString.push(`📝 Отвечено репортов: ${allReport}`);
    allString.push(`⛔ Заблокировано игроков: ${allBan}`);
    allString.push(`✅ Разблокировано игроков: ${allUnban}`);
    allString.push(`🛡 Выдано варнов: ${allWarn}`);
    allString.push(`🚪 Кикнуто игроков: ${allKick}`);
    allString.push(`👮 Посажено в деморган: ${allJail}`);
    allString.push(`🤐 Выдано мутов: ${allMute}`);
    allString.push(`🤫 Заблокировано репортов: ${allRepMute}`);
    allString.push(`🅰️ Выдано/Снято админок: ${allGiveAdmin} / ${allTakeAdmin}`);
    allString.push(`🧑‍⚕️ Поставлено лидеров: ${allMakeleaders}`);
    allString.push(`🔔 Сообщений в /ao: ${allAo}`);
    allString.push(`🗣️ Сообщений в /pm: ${allPm}`);
    allString.push(`🔎 Слежек за игроками: ${allRecons}`);
    allString.push(`🎟️ Выдано талонов анти-деморгана: ${allDmgTalonsGive} шт.`);
    allString.push(`🎟️ Выдано талонов анти-мута: ${allMuteTalonsGive} шт.`);
    allString.push(`🎟️ Выдано талонов анти-тюрьмы: ${allJailTalonsGive} шт.`);
    allString.push(`🎟️ Выдано талонов анти-варна: ${allWarnTalonsGive} шт.`);
    allString.push(`👨‍⚖️ Принято/Отклонено залогов на разбан: ${allZalogApprove} / ${allZalogRefusal}`);
    if (+server < 500) {
      allString.push('');
      allString.push(`💴 Деньги на руках: $${money.toLocaleString().replace(/,/g, '.')}`);
      allString.push(`🏦 Деньги в банке: $${bank.toLocaleString().replace(/,/g, '.')}`);
      allString.push(`🪙 AZ-Coins: ${az.toLocaleString().replace(/,/g, '.')} шт.`);
      allString.push(`💸 VC-Coins: VC$${vccoin.toLocaleString().replace(/,/g, '.')}`);
    }

    allString.push('');
    allString.push('➖ Статистика IP-Адресов ➖');
    allString.push(IPString.join('\n'));

    await ctx.sendDocuments(
      [
        {
          filename: `log_${nick}_${server}_${+new Date()}.txt`,
          value: Buffer.from(arrayLogs.join('\n'))
        }
      ],
      {
        message: allString.join('\n'),
        dont_parse_links: true,
        disable_mentions: true,
        peer_id: ctx.peerId
      }
    );

    await message.editMessage({
      message: `✅ Информация о ${nick} успешно сформирована!`,
      disable_mentions: true
    });
    return;
  }
}

export default new CheckCommands();

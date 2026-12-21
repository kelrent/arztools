import logger from '~/logger';
import { KeyboardBuilder } from 'vk-io';
import { FRACTION, getCountServers, getServerInfo, VIP_LEVEL } from '~/constants';
import Shinoa from '~/structures/Shinoa';
import distanceBetweenIps from '~/helpers/distanceBetweenIps';
import nws from '~/helpers/numberWithSpaces';
import pingUser from '~/helpers/pingUser';
import getBitcoinPrice from '~/helpers/getBitcoinPrice';
import { getTimeAgo } from '~/helpers/timeAgoInit';
import calculateExpForLevel from '~/helpers/calculateExpForLevel';
import buildMessageAsHTML from '~/helpers/buildMessageAsHTML';
import { IShinoaAPIChangeNameRecord, IShinoaAPIPlayerInfo } from '~/types';
import techadminsService from '~/services/techadmins.service';
import plural from '~/helpers/plural';
import { dateToHuman, SQLToHuman } from '~/helpers/dateFormatHelper';

const timeAgo = getTimeAgo();

export interface PlayerInfoOptions {
  player: string;
  server: number;
  showExecutorInfo?: boolean;
  executorId?: number;
  accepterId?: number;
}

interface PlayerInfoResultSuccess {
  success: true;
  data: {
    message: string;
    format_data: string;
    keyboard: KeyboardBuilder;
  };
}

interface PlayerInfoResultError {
  success: false;
  error: string;
}

export type PlayerInfoResult = PlayerInfoResultSuccess | PlayerInfoResultError;

export class PlayerInfoBuilder {
  private formatNameHistory(name: IShinoaAPIChangeNameRecord): string {
    return `${name.date}: ${name.old} ➡ ${name.new} [ID: ${name.account_id}]`;
  }

  private async getPlayerData(nickname: string, server: number) {
    try {
      const answer = await Shinoa.player(nickname, server);
      return { success: true, data: answer.data.data };
    } catch (e: any) {
      logger.error(e);
      const errorMessage = e.response?.message ? `⚠️ Ошибка от Shinoa: ${e.response.message}` : `⚠️ Ошибка от Shinoa: ${e.message} [#${e.statusCode || 'N/A'}]`;
      return { success: false, error: errorMessage };
    }
  }

  private async getPlayerBan(playerName: string, server: number) {
    try {
      const playerBan = await Shinoa.punish(playerName, server).then((r: { data: { ban: any } }) => r.data.ban);
      return playerBan;
    } catch (e) {
      logger.error(e);
      return null;
    }
  }

  private calculateCoinStats(inventory: any) {
    return inventory.stock.reduce(
      (
        stats: {
          euro: number;
          chips: number;
          btc: number;
          asc: number;
          vice: number;
        },
        item: { item_id: any; amount: string | number }
      ) => {
        switch (item.item_id) {
          case 1080:
            stats.euro += +item.amount;
            break;
          case 530:
            stats.chips += +item.amount;
            break;
          case 1811:
            stats.btc += +item.amount;
            break;
          case 5996:
            stats.asc += +item.amount;
            break;
          case 4608:
            stats.vice += +item.amount;
            break;
        }
        return stats;
      },
      {
        chips: 0,
        euro: 0,
        btc: 0,
        asc: 0,
        vice: 0
      }
    );
  }

  private async createKeyboard(playerInfo: IShinoaAPIPlayerInfo, server: number) {
    const keyboard = new KeyboardBuilder().inline();

    keyboard.row();
    keyboard.callbackButton({
      label: 'Наказания',
      color: 'negative',
      payload: {
        command: 'getPunishes',
        player: playerInfo.id,
        server: server,
        limit: 20
      }
    });
    keyboard.callbackButton({
      label: 'Имущество',
      color: 'primary',
      payload: {
        command: 'getProperty',
        player: playerInfo.id,
        server: server
      }
    });
    keyboard.callbackButton({
      label: 'Никнеймы',
      color: 'primary',
      payload: {
        command: 'getNameHistory',
        player: playerInfo.id,
        server: server
      }
    });
    keyboard.callbackButton({
      label: 'FULL',
      color: 'positive',
      payload: {
        command: 'getFullInfo',
        player: playerInfo.id,
        server: server
      }
    });

    keyboard.row();

    if (playerInfo.vk_id) {
      keyboard.callbackButton({
        label: 'VK',
        color: 'secondary',
        payload: {
          command: 'checkVK',
          vk: playerInfo.vk_id
        }
      });
    }

    if (playerInfo.tg_id) {
      keyboard.callbackButton({
        label: 'TG',
        color: 'secondary',
        payload: {
          command: 'checkTG',
          tg: playerInfo.tg_id
        }
      });
    }

    if (playerInfo.email && playerInfo.email.includes('@')) {
      keyboard.callbackButton({
        label: 'Email',
        color: 'secondary',
        payload: {
          command: 'checkEmail',
          email: playerInfo.email
        }
      });
    }

    keyboard.row();
    keyboard.callbackButton({
      label: 'Онлайн (7 дн.)',
      color: 'secondary',
      payload: {
        command: 'getOnline',
        player: playerInfo.name,
        server: server,
        days: 7
      }
    });
    keyboard.callbackButton({
      label: 'Онлайн (30 дн.)',
      color: 'secondary',
      payload: {
        command: 'getOnline',
        player: playerInfo.name,
        server: server,
        days: 30
      }
    });

    return keyboard;
  }

  private formatLastLogin(lastLogin: any): { date: Date | null; ago: string } {
    let lastLoginDate: Date | null = null;
    let lastLoginAgo: string = '[нет данных]';

    try {
      if (typeof lastLogin === 'number' || /^\d+$/.test(lastLogin.toString())) {
        const timestamp = typeof lastLogin === 'number' ? lastLogin : parseInt(lastLogin.toString());
        lastLoginDate = new Date(timestamp * 1000);
        lastLoginAgo = timeAgo.format(lastLoginDate);
      } else {
        const strLastLogin = lastLogin.toString();
        const matchResult = strLastLogin.match(/(\d{2}\.\d{2}\.\d{4}) - (\d{1,2}:\d{2}:\d{2})/);
        if (matchResult) {
          const [, datePart, timePart] = matchResult;
          const [day, month, year] = datePart.split('.').map(Number);
          const [hour, minute, second] = timePart.split(':').map(Number);
          lastLoginDate = new Date(year, month - 1, day, hour, minute, second);
          lastLoginAgo = timeAgo.format(lastLoginDate);
        } else {
          lastLoginDate = null;
          lastLoginAgo = '[нет данных]';
        }
      }
    } catch (e) {
      logger.error(e);
      lastLoginDate = null;
      lastLoginAgo = '[нет данных]';
    }

    return { date: lastLoginDate, ago: lastLoginAgo };
  }

  private formatPunishesInfo(playerInfo: IShinoaAPIPlayerInfo): string {
    const result: string[] = [];

    if (playerInfo.jail_time > 0) {
      const h = playerInfo.jail_time / 3600 | 0;
      const m = playerInfo.jail_time % 3600 / 60 | 0;
      result.push(`🚩 В деморгане (ещё ${h} ч. ${m} м.)`);
    } else {
      result.push(`👌 Не в деморгане`);
    }

    if (playerInfo.mute_time > 0) {
      const h = playerInfo.mute_time / 3600 | 0;
      const m = playerInfo.mute_time % 3600 / 60 | 0;
      result.push(`🚩 Заглушен (ещё ${h} ч. ${m} м.)`);
    } else {
      result.push(`👌 Не заглушен`);
    }

    if (playerInfo.warns > 0) {
      const warns = plural(playerInfo.warns, "активный варн", "активных варна", "активных варнов", true);
      result.push(`🚩 Есть ${warns}`);
    } else {
      result.push(`👌 Активных варнов нет`);
    }

    return result.join("\n");
  }

  private formatBanInfo(playerBan: any): string {
    try {
      return playerBan
        ? [
          `⛔ <b>Аккаунт заблокирован!</b>`,
          `Заблокировал: ${playerBan.admin}`,
          `Причина: ${playerBan.reason}`,
          `Количество дней: ${Math.ceil((new Date(playerBan.unbandate).getTime() - new Date(playerBan.bandate).getTime()) / (1000 * 60 * 60 * 24))}`,
          `Дата блокировки: ${SQLToHuman(playerBan.bandate)} (${timeAgo.format(new Date(playerBan.bandate))})`,
          `Дата разблокировки: ${SQLToHuman(playerBan.unbandate)} (${timeAgo.format(new Date(playerBan.unbandate))})`
        ].join('\n')
        : '✅ Аккаунт не заблокирован';
    } catch (e) {
      logger.error(e);
      return '⚠️ Нет данных о блокировке';
    }
  }

  private indf(count: number): string {
    return count >= 0 ? `$${nws(count)}` : 'Отсутствует';
  }

  async build(options: PlayerInfoOptions): Promise<PlayerInfoResult> {
    const { player, server, showExecutorInfo = false, executorId, accepterId } = options;
    const now = new Date();

    const playerDataResult = await this.getPlayerData(player, server);
    if (!playerDataResult.success) {
      return { success: false, error: playerDataResult.error! };
    }

    const playerResponse = playerDataResult.data;
    if (!playerResponse) {
      try {
        const {
          data: { data: nameHistory }
        } = await Shinoa.name(player, server);
        const serverName = await getServerInfo(server).then((r) => r?.shortName ?? 'Неизвестный');
        const historyInfo = nameHistory && nameHistory.length > 0 ? ':\n' + nameHistory.map(this.formatNameHistory).join('\n') : ' не обнаружены';

        return {
          success: false,
          error: `❌ Не удалось найти аккаунт ${player} с сервера ${serverName}\n\n🔎 Смены никнеймов${historyInfo}`
        };
      } catch (e) {
        logger.error(e);
        return { success: false, error: '❌ Не удалось найти аккаунт и получить историю смены никнеймов' };
      }
    }

    const [playerBan, ipInfo, count, courseBitcoin] = await Promise.all([
      this.getPlayerBan(playerResponse.info.name, server),
      distanceBetweenIps(playerResponse.info.reg_ip, playerResponse.info.last_ip),
      getCountServers(),
      getBitcoinPrice()
    ]);

    const coinStats = this.calculateCoinStats(playerResponse.inventory);
    const { date: lastLoginDate, ago: lastLoginAgo } = this.formatLastLogin(playerResponse.info.last_login);

    const allMoney =
      playerResponse.info.cash +
      playerResponse.info.bank +
      Math.max(playerResponse.info.individual_account, 0) +
      Math.max(playerResponse.info.individual_account_2, 0) +
      Math.max(playerResponse.info.individual_account_3, 0) +
      Math.max(playerResponse.info.individual_account_4, 0) +
      Math.max(playerResponse.info.individual_account_5, 0) +
      Math.max(playerResponse.info.individual_account_6, 0) +
      playerResponse.info.deposit +
      coinStats.euro * 6_000 +
      coinStats.btc * courseBitcoin +
      coinStats.chips * 90 +
      coinStats.vice * 100 +
      coinStats.asc * (count * 1000);

    const banInfo = this.formatBanInfo(playerBan);
    const punishesInfo = this.formatPunishesInfo(playerResponse.info);

    const logsUrl = `https://arizonarp.logsparser.info/?server_number=${server}&sort=desc&player=${playerResponse.info.id}`;

    let fraction = FRACTION[playerResponse.info.member];
    if (playerResponse.info.member !== 0) {
      fraction = `${fraction} [${playerResponse.info.rank} ранг]`;
    }

    const playerRegDate =
      playerResponse.info.reg_date === '0000-00-00 00:00:00'
        ? (() => {
          const march2020 = new Date(2020, 2, 1);
          let years = now.getFullYear() - march2020.getFullYear();
          const m = now.getMonth() - march2020.getMonth();
          if (m < 0 || (m === 0 && now.getDate() < march2020.getDate())) {
            years--;
          }

          return `Нет данных (более ${years} лет назад)`;
        })()
        : SQLToHuman(playerResponse.info.reg_date);

    const addVipInfo =
      playerResponse.info.add_vip_time === '1970-01-01 02:59:59'
        ? 'FOREVER'
        : playerResponse.info.add_vip_time === '1970-01-01 03:00:00'
          ? 'Не активировался'
          : new Date(playerResponse.info.add_vip_time) < now
            ? `Закончился ` + SQLToHuman(playerResponse.info.add_vip_time)
            : `До ` + SQLToHuman(playerResponse.info.add_vip_time);

    const lvlEmj = playerResponse.info.level < 20
      ? "🌱"
      : playerResponse.info.level < 80
        ? "🌿"
        : "🌳";

    const messages = [
      `<b>[${server.toString().padStart(2, '0')}]${playerResponse.info.name} (ID: <a href="${logsUrl}">${playerResponse.info.id}</a>)</b>`,
      ``,
      `${lvlEmj} Уровень персонажа: ${playerResponse.info.level} [EXP: ${playerResponse.info.exp} / ${calculateExpForLevel(playerResponse.info.level + 1)}]`,
      `🅰️ Уровень админки: ${playerResponse.info.admin_level}`,
      `⏫ Статус VIP: ${VIP_LEVEL[playerResponse.info.vip]} (${playerResponse.info.vip})`,
      `🎗️ ADD VIP: ${addVipInfo}`,
      `🏢 Фракция: ${fraction}`,
      `🧺 Доп. слотов: ${playerResponse.info.bought_slots_count}`,
      `🏅 Пенсионное улучшение: ${playerResponse.info.upgrade_pension === 1 ? 'Есть' : 'Нет'}`,
      `🪙 AZ-Coins: ${nws(playerResponse.info.donate)} [Не активировано: ${nws(playerResponse.info.inactive_donate)}]`,
      `📅 Дата регистрации: ${playerRegDate}`,
      ``,
      `Наличные: $${nws(playerResponse.info.cash)}`,
      `В банке: $${nws(playerResponse.info.bank)}`,
      `На депозите: $${nws(playerResponse.info.deposit)}`,
      `Личный счёт №1: ${this.indf(playerResponse.info.individual_account)}`,
      `Личный счёт №2: ${this.indf(playerResponse.info.individual_account_2)}`,
      `Личный счёт №3: ${this.indf(playerResponse.info.individual_account_3)}`,
      `Личный счёт №4: ${this.indf(playerResponse.info.individual_account_4)}`,
      `Личный счёт №5: ${this.indf(playerResponse.info.individual_account_5)}`,
      `Личный счёт №6: ${this.indf(playerResponse.info.individual_account_6)}`,
      `Евро: ${nws(+coinStats.euro)} → $${nws(coinStats.euro * 6_000)}`,
      `Биткоин: ${nws(coinStats.btc)} → $${nws(courseBitcoin * coinStats.btc)}`,
      `ASC: ${nws(coinStats.asc)} → $${nws(coinStats.asc * (count * 1000))}`,
      `$VC: ${nws(coinStats.vice)} → ~$${nws(coinStats.vice * 100)}`,
      `Фишки казино: ${nws(coinStats.chips)} → $${nws(coinStats.chips * 90)}`,
      `💸 <b>Суммарно денег: ~$${nws(allMoney)}</b>`,
      ``,
      `📬 Почта: ${playerResponse.info.email !== 'No Mail Adress' ? playerResponse.info.email : 'Не привязана'}`,
      `🔗 VK: ${playerResponse.info.vk_id ? `vk.ru/id${playerResponse.info.vk_id}` : 'Не привязан'}`,
      `🔗 TG: ${playerResponse.info.tg_id ? `ID-${playerResponse.info.tg_id}` : 'Не привязан'}`,
      ``,
      `${playerResponse.info.online === 1001 ? `🟥 Был(-а) в сети ${lastLoginAgo}` : `🟩 Сейчас в сети [ID: ${playerResponse.info.online}]`}`,
      `🕒 Авторизация ${lastLoginDate ? dateToHuman(lastLoginDate) : '[нет данных]'}`,
      `📡 R-IP: ${playerResponse.info.reg_ip} [${ipInfo.ip1_location}, ${ipInfo.ip1_as}]`,
      `📡 L-IP: ${playerResponse.info.last_ip} [${ipInfo.ip2_location}, ${ipInfo.ip2_as}]`,
      `🌐 Расстояние: ~${Math.round(ipInfo.distance)} км.`,
      ``,
      punishesInfo,
      ``,
      banInfo
    ];

    if (showExecutorInfo && executorId && accepterId) {
      const executor = await techadminsService.getTechAdminByVkID(executorId);
      const accepter = await techadminsService.getTechAdminByVkID(accepterId);

      const executorPing = await pingUser(executorId, `${executor?.nickname} (S: ${executor?.server})`);
      const accepterPing = await pingUser(accepterId, `${accepter?.nickname} (S: ${accepter?.server})`);

      messages.push(``);
      messages.push(`Предоставлено по запросу: ${executorPing}`);
      messages.push(`Принял(-а) форму: ${accepterPing}`);
    }

    const keyboard = await this.createKeyboard(playerResponse.info, server);

    return {
      success: true,
      data: {
        ...buildMessageAsHTML(messages.join('\n')),
        keyboard
      }
    };
  }
}

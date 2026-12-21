import logger from '~/logger';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { KeyboardBuilder } from 'vk-io';
import Shinoa from '~/structures/Shinoa';
import generateHashFromString from '~/helpers/generateHashFromString';
import wait from '~/helpers/wait';
import { getCountServers } from '~/constants';
import getBitcoinPrice from '~/helpers/getBitcoinPrice';
import buildMessageAsHTML from '~/helpers/buildMessageAsHTML';
import plural from '~/helpers/plural';
import { IShinoaAPIPlayerInfo, IShinoaAPIPunishBan, IShinoaAPIPunish, IShinoaAPIPlayerInventoryItem } from '~/types';
import { SITES_DIR } from '~/envs';
import abortService from '~/services/abort.service';

export interface PlayerFullInfoOptions {
  player: string | number;
  server: number;
  abortKey?: string;
}

export type PlayerFullInfoProgressCallback = (foundCount: number) => Promise<void> | void;

interface FoundBy {
  type: 'cmd' | 'email' | 'vk' | 'tg';
  value: string | number;
}

interface ActiveBan {
  reason: string;
  date: string;
  until: string;
  days: number;
}

interface PunishesCount {
  ban: number;
  jail: number;
  warn: number;
  mute: number;
  repmute: number;
}

interface BanLogEntry {
  server: number;
  date: string;
  log: string;
}

interface AccountInfo {
  found_by: FoundBy;
  nick: string;
  server: number;
  uid: number;
  lvl: number;
  all_money: number;
  az: number;
  tg_id: number | null;
  vk_id: number | null;
  email: string | null;
  active_ban: ActiveBan | null;
  punishes_count: PunishesCount;
  ban_log: BanLogEntry[];
}

interface PlayerFullInfoResultSuccess {
  success: true;
  data: {
    message: string;
    format_data: string;
    keyboard: KeyboardBuilder;
  };
  accounts: AccountInfo[];
  filePath: string;
  fileId: string;
}

interface PlayerFullInfoResultError {
  success: false;
  error: string;
}

export type PlayerFullInfoResult = PlayerFullInfoResultSuccess | PlayerFullInfoResultError;

export class PlayerFullInfoBuilder {
  private readonly FULL_INFO_DIR = path.join(SITES_DIR, 'storage.arztools.tech', 'tech', 'fullinfo');
  private readonly MAX_EXECUTION_TIME = 10 * 60 * 1000;
  private readonly MAX_ACCOUNTS = 200;

  private processedAccounts: Set<string>;
  private accounts: AccountInfo[];
  private courseBitcoin: number = 0;
  private serverCount: number = 0;
  private startTime: number = 0;
  private timeoutReached: boolean = false;
  private maxAccountsReached: boolean = false;
  private progressCallback?: PlayerFullInfoProgressCallback;

  constructor() {
    this.processedAccounts = new Set();
    this.accounts = [];
  }

  private getAccountKey(player: string | number, server: number): string {
    if (typeof player === 'number') {
      return `id_${player}_${server}`;
    }

    return `${player.toLowerCase()}_${server}`;
  }

  private isAccountProcessed(player: string | number, server: number): boolean {
    return this.processedAccounts.has(this.getAccountKey(player, server));
  }

  private isTimeoutReached(): boolean {
    const elapsed = Date.now() - this.startTime;
    return elapsed >= this.MAX_EXECUTION_TIME;
  }

  private isMaxAccountsReached(): boolean {
    return this.accounts.length >= this.MAX_ACCOUNTS;
  }

  private shouldStopSearch(): boolean {
    if (this.isTimeoutReached() && !this.timeoutReached) {
      this.timeoutReached = true;
      return true;
    }

    if (this.isMaxAccountsReached() && !this.maxAccountsReached) {
      this.maxAccountsReached = true;
      return true;
    }

    return this.timeoutReached || this.maxAccountsReached;
  }

  private markAccountAsProcessed(player: string | number, server: number): void {
    this.processedAccounts.add(this.getAccountKey(player, server));
  }

  private async getPlayerData(player: string | number, server: number, abortKey?: string) {
    try {
      const signal = abortKey ? abortService.getOperation(abortKey)?.controller.signal : undefined;
      await wait(1000, signal);
      const answer = await Shinoa.player(player, server, abortKey);
      return { success: true, data: answer.data.data };
    } catch (e: any) {
      if (e.message === 'canceled') {
        throw e;
      }

      logger.error(`Ошибка получения данных игрока ${player} (S${server}):`, e.message);
      return {
        success: false,
        error: `❌ Не удалось найти информацию об аккаунте ${player} на сервере №${server}`
      };
    }
  }

  private async getPlayerPunishes(accountId: number, server: number, abortKey?: string) {
    try {
      const signal = abortKey ? abortService.getOperation(abortKey)?.controller.signal : undefined;
      await wait(1000, signal);
      const answer = await Shinoa.punish(accountId, server, abortKey);
      return {
        success: true,
        ban: answer.data.ban,
        punishes: answer.data.punish || []
      };
    } catch (e: any) {
      if (e.message === 'canceled') {
        throw e;
      }

      logger.error(`Ошибка получения наказаний игрока ${accountId} (S${server}):`, e.message);
      return { success: false, ban: null, punishes: [] };
    }
  }

  private calculateAllMoney(playerInfo: IShinoaAPIPlayerInfo, inventory: any): number {
    const coinStats = this.calculateCoinStats(inventory);

    return (
      playerInfo.cash +
      playerInfo.bank +
      Math.max(playerInfo.individual_account, 0) +
      Math.max(playerInfo.individual_account_2, 0) +
      Math.max(playerInfo.individual_account_3, 0) +
      Math.max(playerInfo.individual_account_4, 0) +
      Math.max(playerInfo.individual_account_5, 0) +
      Math.max(playerInfo.individual_account_6, 0) +
      playerInfo.deposit +
      coinStats.euro * 6_000 +
      coinStats.btc * this.courseBitcoin +
      coinStats.chips * 90 +
      coinStats.vice * 100 +
      coinStats.asc * (this.serverCount * 1000)
    );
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
        item: IShinoaAPIPlayerInventoryItem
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

  private formatActiveBan(ban: IShinoaAPIPunishBan | null): ActiveBan | null {
    if (!ban) return null;

    try {
      const banDate = new Date(ban.bandate);
      const unbanDate = new Date(ban.unbandate);
      const days = Math.ceil((unbanDate.getTime() - banDate.getTime()) / (1000 * 60 * 60 * 24));

      return {
        reason: ban.reason,
        date: ban.bandate.split(' ')[0],
        until: ban.unbandate.split(' ')[0],
        days: days
      };
    } catch (e) {
      logger.error('Ошибка форматирования бана:', e);
      return null;
    }
  }

  private countPunishes(punishes: IShinoaAPIPunish[]): PunishesCount {
    const count: PunishesCount = {
      ban: 0,
      jail: 0,
      warn: 0,
      mute: 0,
      repmute: 0
    };

    for (const punish of punishes) {
      const reason = punish.reason.toLowerCase();
      if (reason.match(/забанил .* игрока/i)) {
        count.ban++;
      } else if (reason.match(/в деморган/i) || reason.match(/минут деморгана/i)) {
        count.jail++;
      } else if (reason.match(/выдал варн/i) || reason.match(/установил \d+ варнов/i)) {
        count.warn++;
      } else if (reason.match(/заглушил/i)) {
        count.mute++;
      } else if (reason.match(/заблокировал репорт/i)) {
        count.repmute++;
      }
    }

    return count;
  }

  private formatBanLog(punishes: IShinoaAPIPunish[], server: number): BanLogEntry[] {
    const banLog: BanLogEntry[] = [];

    for (const punish of punishes) {
      const reason = punish.reason.toLowerCase();
      if (reason.match(/забанил .* игрока/i)) {
        banLog.push({
          server: server,
          date: punish.date,
          log: punish.reason
        });
      }
    }

    return banLog;
  }

  private async processAccount(player: string | number, server: number, foundBy: FoundBy, depth: number = 0, abortKey?: string): Promise<void> {
    if (this.shouldStopSearch()) {
      return;
    }

    if (this.isAccountProcessed(player, server)) {
      return;
    }

    const playerDataResult = await this.getPlayerData(player, server, abortKey);
    if (!playerDataResult.success || !playerDataResult.data) {
      logger.warn(`Не удалось получить данные для ${player} (S${server})`);
      return;
    }

    const playerData = playerDataResult.data;
    const playerInfo = playerData.info;

    this.markAccountAsProcessed(playerInfo.id, server);

    const punishesResult = await this.getPlayerPunishes(playerInfo.id, server, abortKey);

    const accountInfo: AccountInfo = {
      found_by: foundBy,
      nick: playerInfo.name,
      server: server,
      uid: playerInfo.id,
      lvl: playerInfo.level,
      all_money: this.calculateAllMoney(playerInfo, playerData.inventory),
      az: playerInfo.donate,
      tg_id: playerInfo.tg_id,
      vk_id: playerInfo.vk_id,
      email: playerInfo.email !== 'No Mail Adress' && playerInfo.email.includes('@') ? playerInfo.email : null,
      active_ban: this.formatActiveBan(punishesResult.ban),
      punishes_count: this.countPunishes(punishesResult.punishes),
      ban_log: this.formatBanLog(punishesResult.punishes, server)
    };

    this.accounts.push(accountInfo);

    if (this.progressCallback) {
      await Promise.resolve(this.progressCallback(this.accounts.length)).catch(() => { });
    }

    await this.findRelatedAccounts(accountInfo, depth + 1, abortKey);
  }

  private async findRelatedAccounts(account: AccountInfo, depth: number, abortKey?: string): Promise<void> {
    if (this.shouldStopSearch()) {
      return;
    }

    if (account.vk_id && !this.shouldStopSearch()) {
      await this.findAccountsByVK(account.vk_id, depth, abortKey);
    }

    if (account.tg_id && !this.shouldStopSearch()) {
      await this.findAccountsByTG(account.tg_id, depth, abortKey);
    }

    if (account.email && !this.shouldStopSearch()) {
      await this.findAccountsByEmail(account.email, depth, abortKey);
    }
  }

  private async findAccountsByVK(vkId: number, depth: number, abortKey?: string): Promise<void> {
    try {
      const signal = abortKey ? abortService.getOperation(abortKey)?.controller.signal : undefined;
      await wait(1000, signal);
      const answer = await Shinoa.getByVkId(vkId, abortKey);
      const accounts = answer.data.data.game;

      for (const acc of accounts) {
        if (acc.server_id === 0) continue;

        await this.processAccount(acc.account_id, acc.server_is_mobile === 1 ? acc.server_id + 100 : acc.server_id, { type: 'vk', value: vkId }, depth, abortKey);
      }
    } catch (e: any) {
      if (e.message === 'canceled') {
        throw e;
      }

      logger.error(`Ошибка поиска по VK ID ${vkId}:`, e.message);
    }
  }

  private async findAccountsByTG(tgId: number, depth: number, abortKey?: string): Promise<void> {
    try {
      const signal = abortKey ? abortService.getOperation(abortKey)?.controller.signal : undefined;
      await wait(1000, signal);
      const answer = await Shinoa.getByTelegramId(tgId.toString(), abortKey);
      const accounts = answer.data;

      for (const acc of accounts) {
        if (acc.server_id === 0) continue;

        await this.processAccount(acc.account_id, acc.server_is_mobile === 1 ? acc.server_id + 100 : acc.server_id, { type: 'tg', value: tgId }, depth, abortKey);
      }
    } catch (e: any) {
      if (e.message === 'canceled') {
        throw e;
      }

      logger.error(`Ошибка поиска по TG ID ${tgId}:`, e.message);
    }
  }

  private async findAccountsByEmail(email: string, depth: number, abortKey?: string): Promise<void> {
    try {
      const signal = abortKey ? abortService.getOperation(abortKey)?.controller.signal : undefined;
      await wait(1000, signal);
      const answer = await Shinoa.getByEmail(email, abortKey);
      const accounts = answer.data.data;

      for (const acc of accounts) {
        if (acc.serverId === 0) continue;

        await this.processAccount(acc.id, acc.serverId, { type: 'email', value: email }, depth, abortKey);
      }
    } catch (e: any) {
      if (e.message === 'canceled') {
        throw e;
      }

      logger.error(`Ошибка поиска по Email ${email}:`, e.message);
    }
  }

  private async saveToFile(player: string, server: number): Promise<string> {
    const hash = generateHashFromString(`${player.toLowerCase()}_${server}`);
    const fileName = `${hash.substring(0, 16)}.json`;
    const filePath = path.join(this.FULL_INFO_DIR, fileName);

    try {
      await fs.mkdir(this.FULL_INFO_DIR, { recursive: true });

      await fs.writeFile(filePath, JSON.stringify(this.accounts, null, 2), 'utf-8');

      logger.success(`Создан новый отчёт: ${filePath}`);
      return filePath;
    } catch (e: any) {
      logger.error('Ошибка сохранения файла:', e);
      throw new Error(`Не удалось сохранить файл: ${e.message}`);
    }
  }

  private formatResult(player: string, server: number, accountsCount?: number, isCached: boolean = false): string {
    const count = accountsCount ?? this.accounts.length;
    const accountWord = plural(count, 'аккаунт', 'аккаунта', 'аккаунтов');

    const lines: string[] = [`✅ Поиск других аккаунтов игрока ${player} [Сервер: ${server}] окончен`, `Найдено: <b>${count} ${accountWord}</b>`];

    if (!isCached) {
      lines.push('');
      if (this.timeoutReached) {
        lines.push(`ℹ️ Поиск досрочно завершён, так как <b>достигнут лимит времени выполнения</b> (${this.MAX_EXECUTION_TIME / 1000 / 60} мин)`);
      }

      if (this.maxAccountsReached) {
        lines.push(`ℹ️ Поиск досрочно завершён, так как <b>достигнут лимит количества аккаунтов</b> (${this.MAX_ACCOUNTS})`);
      }
    } else {
      lines.push('');
      lines.push(`ℹ️ Результат уже был запрошен ранее (взято из кэша)`);
    }

    lines.push(``);
    lines.push(`Полный отчёт доступен по кнопке ниже в течении <u>48 часов</u>`);

    return lines.join('\n');
  }

  private createKeyboard(fileId: string): KeyboardBuilder {
    const keyboard = new KeyboardBuilder().inline();

    keyboard.urlButton({
      label: '📊 Открыть полный отчёт',
      url: `https://api.arztools.tech/tech/fullinfo?id=${fileId}`
    });

    return keyboard;
  }

  private async getCachedResult(player: string, server: number): Promise<{ exists: boolean; data?: AccountInfo[]; fileId?: string; filePath?: string }> {
    const hash = generateHashFromString(`${player.toLowerCase()}_${server}`);
    const fileName = `${hash.substring(0, 16)}.json`;
    const filePath = path.join(this.FULL_INFO_DIR, fileName);

    try {
      await fs.access(filePath);
      const fileContent = await fs.readFile(filePath, 'utf-8');
      const accounts = JSON.parse(fileContent) as AccountInfo[];
      const fileId = fileName.replace('.json', '');

      return {
        exists: true,
        data: accounts,
        fileId: fileId,
        filePath: filePath
      };
    } catch {
      return { exists: false };
    }
  }

  async build(options: PlayerFullInfoOptions, progressCallback?: PlayerFullInfoProgressCallback): Promise<PlayerFullInfoResult> {
    let player = options.player;
    const server = options.server;
    const abortKey = options.abortKey;
    this.progressCallback = progressCallback;

    if (abortKey) {
      abortService.createOperation(abortKey);
    }

    try {
      if (!isNaN(+player)) {
        const playerDataResult = await this.getPlayerData(player, server, abortKey);
        if (!playerDataResult.success || !playerDataResult.data) {
          return {
            success: false,
            error: `❌ Не удалось выполнить поиск по ID аккаунта, попробуйте по никнейму`
          };
        } else {
          player = playerDataResult.data.info.name;
        }
      }

      player = player as string;

      const cached = await this.getCachedResult(player, server);
      if (cached.exists && cached.data && cached.fileId && cached.filePath) {
        const message = this.formatResult(player, server, cached.data.length, true);
        const keyboard = this.createKeyboard(cached.fileId);

        return {
          success: true,
          data: {
            ...buildMessageAsHTML(message),
            keyboard
          },
          accounts: cached.data,
          filePath: cached.filePath,
          fileId: cached.fileId
        };
      }

      this.processedAccounts.clear();
      this.accounts = [];
      this.startTime = Date.now();
      this.timeoutReached = false;
      this.maxAccountsReached = false;

      [this.courseBitcoin, this.serverCount] = await Promise.all([getBitcoinPrice(), getCountServers()]);

      await this.processAccount(player, server, { type: 'cmd', value: `/fullinfo ${player} ${server}` }, 0, abortKey);

      if (this.accounts.length === 0) {
        return {
          success: false,
          error: `❌ Не удалось найти информацию об аккаунте ${player} на сервере №${server}`
        };
      }

      const filePath = await this.saveToFile(player, server);
      const fileId = path.basename(filePath).replace('.json', '');
      const message = this.formatResult(player, server);
      const keyboard = this.createKeyboard(fileId);

      return {
        success: true,
        data: {
          ...buildMessageAsHTML(message),
          keyboard
        },
        accounts: this.accounts,
        filePath: filePath,
        fileId: fileId
      };
    } catch (e: any) {
      if (e.message === 'canceled') {
        return {
          success: false,
          error: 'ℹ️ Операция была отменена пользователем'
        };
      }

      throw e;
    } finally {
      if (abortKey) {
        abortService.deleteOperation(abortKey);
      }
    }
  }
}

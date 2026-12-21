import logger from '~/logger';
import Shinoa from '~/structures/Shinoa';
import wait from '~/helpers/wait';
import { IShinoaAPIGetByTelegramIdAccount, IShinoaAPIPunishBan } from '~/types';
import plural from '~/helpers/plural';

export interface TGAccountsOptions {
  tgId: number;
  checkBans: boolean;
  checkBansLimit?: number;
}

interface TGAccountsResultSuccess {
  success: true;
  data: {
    message: string;
  };
}

interface TGAccountsResultError {
  success: false;
  error: string;
}

export type TGAccountsResult = TGAccountsResultSuccess | TGAccountsResultError;

export class TGAccountsBuilder {
  private async formatAccount(acc: IShinoaAPIGetByTelegramIdAccount, index: number, checkBans: boolean, checkBansLimit: number): Promise<string> {
    let serverId = acc.server_is_mobile === 1 ? acc.server_id + 100 : acc.server_id;
    const base = `${serverId.toString().padStart(2, '0')} | ${acc.account_name} [${acc.account_id}]`;

    if (!checkBans) {
      return base;
    }

    if (index > checkBansLimit) {
      return `❔ ${base}`;
    }

    if (serverId === 0) {
      return `✅ ${base}`;
    }

    await wait(2500);

    const playerBan = await Shinoa.punish(acc.account_name, serverId)
      .then((r: { data: { ban: IShinoaAPIPunishBan | null } }) => r.data.ban)
      .catch(() => null);

    const statusIcon = playerBan ? '⛔' : '✅';
    const banInfo = playerBan ? ` - "${playerBan.reason}" (до ${playerBan.unbandate.split(/\s+/)[0]})` : '';
    return `${statusIcon} ${base}${banInfo}`;
  }

  private async getAccountsByTGId(tgId: number) {
    try {
      const answer = await Shinoa.getByTelegramId(tgId.toString());
      return { success: true, data: answer.data };
    } catch (e: any) {
      logger.error(e);
      const errorMessage = e.response?.message ? `⚠️ Ошибка от Shinoa: ${e.response.message}` : `⚠️ Ошибка от Shinoa: ${e.message} [#${e.statusCode || 'N/A'}]`;
      return { success: false, error: errorMessage };
    }
  }

  public async build(options: TGAccountsOptions, progressCallback?: (current: number, total: number) => void): Promise<TGAccountsResult> {
    const { tgId, checkBans, checkBansLimit = 60 } = options;

    const accountsResult = await this.getAccountsByTGId(tgId);
    if (!accountsResult.success) {
      return { success: false, error: accountsResult.error! };
    }

    const accounts = accountsResult.data;

    let username = 'noname';
    if (accounts && accounts.length > 0) {
      let timeMax = 0;

      for (const account of accounts) {
        const time = account.attach_complete_timestamp ? new Date(account.attach_complete_timestamp).getTime() : 0;

        if (account.telegram_user_name && time > timeMax) {
          username = 't.me/' + account.telegram_user_name;
          timeMax = time;
        }
      }
    }

    const messages = [`🔗 Привязки к TG ID-${tgId} (${username})`, ``];

    if (!accounts || accounts.length === 0) {
      messages.push('🔎 Не обнаружены');
    } else {
      messages.push(`🔎 Найдено ${plural(accounts.length, 'аккаунт', 'аккаунта', 'аккаунтов', true)}`);

      accounts.sort((a, b) => {
        let server_a = a.server_is_mobile === 1 ? a.server_id + 100 : a.server_id;
        let server_b = b.server_is_mobile === 1 ? b.server_id + 100 : b.server_id;
        return server_a - server_b;
      });

      for (const [i, record] of accounts.entries()) {
        const index = i + 1;
        messages.push(await this.formatAccount(record, index, checkBans, checkBansLimit));
        if (progressCallback && checkBans && index <= checkBansLimit) {
          progressCallback(index, Math.min(accounts.length, checkBansLimit));
        }
      }

      if (checkBans) {
        messages.push('');
        messages.push('✅ = Не в бане | ⛔ = В бане');
        if (accounts.length > checkBansLimit) {
          messages.push(`❔ = Пропущен (лимит ${checkBansLimit})`);
        }
      }
    }

    return {
      success: true,
      data: {
        message: messages.join('\n')
      }
    };
  }
}

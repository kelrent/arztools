import logger from '~/logger';
import Shinoa from '~/structures/Shinoa';
import wait from '~/helpers/wait';
import { IShinoaAPIEmailAccount, IShinoaAPIPunishBan } from '~/types';
import plural from '~/helpers/plural';

export interface EmailAccountsOptions {
  email: string;
  checkBans: boolean;
  checkBansLimit?: number;
}

interface EmailAccountsResultSuccess {
  success: true;
  data: {
    message: string;
  };
}

interface EmailAccountsResultError {
  success: false;
  error: string;
}

export type EmailAccountsResult = EmailAccountsResultSuccess | EmailAccountsResultError;

export class EmailAccountsBuilder {
  private async formatAccount(acc: IShinoaAPIEmailAccount, index: number, checkBans: boolean, checkBansLimit: number): Promise<string> {
    const base = `${acc.serverId.toString().padStart(2, '0')} | ${acc.username} [${acc.id}]`;

    if (!checkBans) {
      return base;
    }

    if (index > checkBansLimit) {
      return `❔ ${base}`;
    }

    if (acc.serverId === 0) {
      return `✅ ${base}`;
    }

    await wait(2500);

    const playerBan = await Shinoa.punish(acc.username, acc.serverId)
      .then((r: { data: { ban: IShinoaAPIPunishBan | null } }) => r.data.ban)
      .catch(() => null);

    const statusIcon = playerBan ? '⛔' : '✅';
    const banInfo = playerBan ? ` - "${playerBan.reason}" (до ${playerBan.unbandate.split(/\s+/)[0]})` : '';
    return `${statusIcon} ${base}${banInfo}`;
  }

  private async getAccountsByEmail(email: string) {
    try {
      const answer = await Shinoa.getByEmail(email);
      return { success: true, data: answer.data.data };
    } catch (e: any) {
      logger.error(e);
      const errorMessage = e.response?.message ? `⚠️ Ошибка от Shinoa: ${e.response.message}` : `⚠️ Ошибка от Shinoa: ${e.message} [#${e.statusCode || 'N/A'}]`;
      return { success: false, error: errorMessage };
    }
  }

  async build(options: EmailAccountsOptions, progressCallback?: (current: number, total: number) => void): Promise<EmailAccountsResult> {
    const { email, checkBans, checkBansLimit = 60 } = options;

    const accountsResult = await this.getAccountsByEmail(email);
    if (!accountsResult.success) {
      return { success: false, error: accountsResult.error! };
    }

    const accounts = accountsResult.data;

    const messages = [`📧 Привязки к почте ${email}`, ``];

    if (!accounts || accounts.length === 0) {
      messages.push('🔎 Не обнаружены');
    } else {
      messages.push(`🔎 Найдено ${plural(accounts.length, 'аккаунт', 'аккаунта', 'аккаунтов', true)}`);

      accounts.sort((a, b) => a.serverId - b.serverId);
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

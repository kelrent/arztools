import logger from '~/logger';
import { getServerInfo } from '~/constants';
import Shinoa from '~/structures/Shinoa';
import { IShinoaAPIChangeNameRecord } from '~/types';
import plural from '~/helpers/plural';

export interface PlayerNamesOptions {
  player: string;
  server: number;
}

interface PlayerNamesResultSuccess {
  success: true;
  data: {
    message: string;
  };
}

interface PlayerNamesResultError {
  success: false;
  error: string;
}

export type PlayerNamesResult = PlayerNamesResultSuccess | PlayerNamesResultError;

export class PlayerNamesBuilder {
  private formatNameHistory(name: IShinoaAPIChangeNameRecord): string {
    return `${name.date}: ${name.old} ➡ ${name.new} [ID: ${name.account_id}]`;
  }

  private async getChangeNickData(nickname: number | string, server: number) {
    try {
      const answer = await Shinoa.name(nickname, server);
      return { success: true, data: answer.data.data };
    } catch (e: any) {
      logger.error(e);
      const errorMessage = e.response?.message ? `⚠️ Ошибка от Shinoa: ${e.response.message}` : `⚠️ Ошибка от Shinoa: ${e.message} [#${e.statusCode || 'N/A'}]`;
      return { success: false, error: errorMessage };
    }
  }

  async build(options: PlayerNamesOptions): Promise<PlayerNamesResult> {
    const { player, server } = options;

    const playerNamesDataResult = await this.getChangeNickData(player, server);
    if (!playerNamesDataResult.success) {
      return { success: false, error: playerNamesDataResult.error! };
    }

    const playerNames = playerNamesDataResult.data;
    const serverName = await getServerInfo(server).then((r) => r?.shortName ?? 'Неизвестный');

    const messages = [`🙍‍♂ Смены ников игрока ${player}`, `🌐 Сервер: ${serverName} (${server})`, ``];

    if (!playerNames || playerNames.length === 0) {
      messages.push('🔎 Не обнаружены');
    } else {
      messages.push(`🔎 Найдено ${playerNames.length} ${plural(playerNames.length, 'запись', 'записей', 'записи')}`);
      for (const record of playerNames) {
        messages.push(this.formatNameHistory(record));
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

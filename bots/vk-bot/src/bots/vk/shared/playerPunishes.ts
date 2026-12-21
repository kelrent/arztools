import logger from '~/logger';
import { getServerInfo } from '~/constants';
import Shinoa from '~/structures/Shinoa';
import { IShinoaAPIPunish } from '~/types';
import plural from '~/helpers/plural';
import { KeyboardBuilder } from 'vk-io';

export interface PlayerPunishesOptions {
  player: string;
  server: number;
  page?: number;
}

interface PlayerPunishesResultSuccess {
  success: true;
  data: {
    message: string;
    keyboard?: any;
  };
}

interface PlayerPunishesResultError {
  success: false;
  error: string;
}

export type PlayerPunishesResult = PlayerPunishesResultSuccess | PlayerPunishesResultError;

export class PlayerPunishesBuilder {
  private formatPunishInfo(punish: IShinoaAPIPunish): string {
    return `${punish.date} | ${punish.reason}`;
  }

  private async getPlayerPunishesData(player: number | string, server: number) {
    try {
      const answer = await Shinoa.punish(player, server);
      return { success: true, data: answer.data.punish };
    } catch (e: any) {
      logger.error(e);
      const errorMessage = e.response?.message ? `⚠️ Ошибка от Shinoa: ${e.response.message}` : `⚠️ Ошибка от Shinoa: ${e.message} [#${e.statusCode || 'N/A'}]`;
      return { success: false, error: errorMessage };
    }
  }

  async build(options: PlayerPunishesOptions): Promise<PlayerPunishesResult> {
    const { player, server, page } = options;

    const playerPunishesResult = await this.getPlayerPunishesData(player, server);
    if (!playerPunishesResult.success) {
      return { success: false, error: playerPunishesResult.error! };
    }

    let currentPage = page;
    if (!currentPage || isNaN(currentPage)) {
      currentPage = 1;
    }

    const recordsPerPage = 10;
    const playerPunishes = playerPunishesResult.data!;
    const totalRecords = playerPunishes?.length || 0;
    const totalPages = Math.ceil(totalRecords / recordsPerPage);
    const startIndex = (currentPage - 1) * recordsPerPage;
    const endIndex = Math.min(startIndex + recordsPerPage, totalRecords);

    const serverName = await getServerInfo(server).then((r) => r?.shortName ?? 'Неизвестный');

    const messages = [`🧑‍⚖️ Наказания игрока ${player}`, `🌐 Сервер: ${serverName} (${server})`, `📄 Страница ${currentPage} из ${totalPages}`, ``];

    if (!playerPunishes || playerPunishes.length === 0) {
      messages.push('🔎 Не обнаружены');
    } else {
      messages.push(`🔎 Найдено ${totalRecords} ${plural(totalRecords, 'запись', 'записи', 'записей')}`);

      const currentPageRecords = playerPunishes.slice(startIndex, endIndex);
      for (const record of currentPageRecords) {
        messages.push(this.formatPunishInfo(record));
      }
    }

    let keyboard = undefined;
    if (totalPages > 1) {
      const keyboardBuilder = new KeyboardBuilder();
      const payloadData = { command: 'getPunishes', player, server };

      keyboardBuilder.callbackButton({
        label: '⏮️',
        color: 'secondary',
        payload: {
          ...payloadData,
          page: 1
        }
      });
      keyboardBuilder.callbackButton({
        label: '◀️',
        color: 'secondary',
        payload: {
          ...payloadData,
          page: Math.max(1, currentPage - 1)
        }
      });
      keyboardBuilder.callbackButton({
        label: '▶️',
        color: 'secondary',
        payload: {
          ...payloadData,
          page: Math.min(totalPages, currentPage + 1)
        }
      });
      keyboardBuilder.callbackButton({
        label: '⏭️',
        color: 'secondary',
        payload: {
          ...payloadData,
          page: totalPages
        }
      });

      keyboard = keyboardBuilder.inline();
    }

    return {
      success: true,
      data: {
        message: messages.join('\n'),
        keyboard: keyboard
      }
    };
  }
}

import logger from '~/logger';
import adminsService from '~/services/admins.service';
import buildMessageAsHTML from '~/helpers/buildMessageAsHTML';
import { KeyboardBuilder } from 'vk-io';

export interface AdminHistoryOptions {
  id: number;
  page?: number;
}

interface AdminHistoryResultSuccess {
  success: true;
  data: {
    message: string;
    keyboard?: any;
  };
}

interface AdminHistoryResultError {
  success: false;
  error: string;
}

export type AdminHistoryResult = AdminHistoryResultSuccess | AdminHistoryResultError;

export class AdminHistoryBuilder {
  private formatLog(date: Date): string {
    return date.toLocaleString('ru-RU');
  }

  private formatLogEntry(log: any): string {
    const regExp = /<a href="user\.php\?id=\d+">([A-zА-я0-9]+)(\s+|)<\/a>/gi;
    const stringRegex = log.log.replace(regExp, '$1');
    return `${this.formatLog(new Date(log.time * 1000))} | ${stringRegex}`;
  }

  private async getAdminLogs(vkId: number, server: number) {
    try {
      const logs = await adminsService.getLogs(vkId, server);
      return { success: true, data: logs };
    } catch (e: any) {
      logger.error(e);
      return { success: false, error: 'Ошибка при получении истории действий администратора' };
    }
  }

  async build(options: AdminHistoryOptions): Promise<AdminHistoryResult> {
    const { id, page } = options;

    const admin = await adminsService.getAdminByVkId(id);
    if (!admin) {
      return { success: false, error: 'Администратор не найден' };
    }

    const logsResult = await this.getAdminLogs(admin.vkid, admin.server);
    if (!logsResult.success) {
      return { success: false, error: logsResult.error! };
    }

    let currentPage = page;
    if (!currentPage || isNaN(currentPage)) {
      currentPage = 1;
    }

    const recordsPerPage = 5;
    const logs = logsResult.data!;
    const totalRecords = logs?.length || 0;
    const totalPages = Math.ceil(totalRecords / recordsPerPage);
    const startIndex = (currentPage - 1) * recordsPerPage;
    const endIndex = Math.min(startIndex + recordsPerPage, totalRecords);

    const messages = [`📖 <b>История администратора ${admin.nick} (S: ${admin.server})</b>`, `📄 <b>Страница ${currentPage} из ${totalPages}</b>`, ``];

    if (!logs || logs.length === 0) {
      return { success: false, error: '🦖 Список действий пуст' };
    } else {
      const currentPageRecords = logs.slice(startIndex, endIndex);
      for (const record of currentPageRecords) {
        messages.push(this.formatLogEntry(record));
      }

      messages.push('');
      messages.push(`🔎 <i>Отображено действий: ${recordsPerPage} из ${totalRecords}</i>`);
    }

    let keyboard = undefined;
    if (totalPages > 1) {
      const keyboardBuilder = new KeyboardBuilder();
      const payloadData = { command: 'adminHistory', id };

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
        ...buildMessageAsHTML(messages.join('\n')),
        keyboard: keyboard
      }
    };
  }
}

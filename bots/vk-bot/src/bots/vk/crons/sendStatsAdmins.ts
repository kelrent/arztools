import { VK_CHAT_REDROOM } from '~/envs';
import { getRandomId } from 'vk-io';
import { getServers } from '~/constants';
import { IDataAdmins } from '~/types';
import BaseCron from '~/structures/BaseCron';
import vk from '~/bots/vk';
import logger from '~/logger';
import authService from '~/services/auth.service';

class SendStatsAdmins extends BaseCron {
  constructor() {
    super({
      data: {
        name: 'sendStatsAdmins',
        time: '15 * * * *',
        description: 'Отправка статистики администрации',
        startOnAppStart: false
      },
      settings: undefined,
      beforeExecute: []
    });
  }

  static async fetchAdmins(serverIds: number[]) {
    try {
      const servers = await authService.getServersByIDs(serverIds);
      if (!servers.length) {
        return '⛔ | Сервера не найден';
      }

      let lastProject = '';
      const abbreviations: Record<string, string> = {
        'Центральный округ': 'ЦО',
        'Южный округ': 'ЮО',
        'Северный округ': 'СО',
        'Восточный округ': 'ВО',
        'Западный округ': 'ЗО',
        'Приморский округ': 'ПО',
        'Федеральный округ': 'ФО'
      };
      const result = [];
      for (const server of servers) {
        if (!server.admins || [2000, 2001, 2002, 666, 500, 0].includes(server.number)) {
          continue;
        }

        const name = abbreviations[server.name] || server.name;

        if (lastProject !== server.project) {
          result.push(`\n${server.project}:`);
          lastProject = server.project;
        }

        if (!server.admins) {
          result.push(`[${server.number}] ${name} | ❗️ A: N/A | ❗ R: N/A`);
          continue;
        }

        const data: IDataAdmins = JSON.parse(server.admins);

        const lastUpdate = Math.round((+new Date() - data.update.time * 1000) / 1000);

        if (lastUpdate > 600) {
          result.push(`[${server.number}] ${name} | ❗️ A: N/A  | ❗ R: N/A | (${lastUpdate} с. назад)`);
          continue;
        }

        result.push(`[${server.number}] ${name} | ${data.count <= 3 ? '⛔️' : '✅'} A: ${data.count} | ${data.report >= 7 ? '⛔️' : '✅'} R: ${data.report}`);
      }

      return result.join('\n');
    } catch (error) {
      logger.error(error);
      return '⛔ | Что-то пошло не так, сообщите разработчикам!';
    }
  }

  static async getServerNumbers() {
    return getServers().then((server) => Object.keys(server).map(Number));
  }

  override async cmd() {
    if (process.env.NODE_ENV === 'development') {
      return;
    }

    const serversNumber = await SendStatsAdmins.getServerNumbers();
    if (!serversNumber.length) {
      await vk.client.api.messages.send({
        peer_id: VK_CHAT_REDROOM,
        message: 'Ошибка при получении списка серверов...',
        random_id: getRandomId()
      });
      return;
    }

    const adminlist = await SendStatsAdmins.fetchAdmins(serversNumber);
    await vk.client.api.messages.send({
      peer_id: VK_CHAT_REDROOM,
      message: '' + adminlist,
      random_id: getRandomId()
    });
  }
}

export default new SendStatsAdmins();

import BaseCron from '~/structures/BaseCron';
import serversService from '~/services/servers.service';
import fetchLauncherStats from '~/helpers/fetchLauncherStats';
import { IDataAdmins } from '~/types';
import logger from '~/logger';
class UpdateServerStatsCron extends BaseCron {
  constructor() {
    super({
      data: {
        name: 'updateServerStats',
        time: '*/10 * * * *', // Каждые 10 минут
        description: 'Обновление статистики серверов',
        startOnAppStart: false
      },
      settings: undefined,
      beforeExecute: []
    });
  }

  override async cmd() {
    if (process.env.NODE_ENV === 'development') {
      return;
    }

    const timeNow = (Date.now() / 1000) | 0;
    const servers = await serversService.getAllServers();
    if (!servers.length) {
      return;
    }

    const launcher = await fetchLauncherStats();

    for (const server of servers) {
      let data: IDataAdmins;
      try {
        data = JSON.parse(server.admins);
      } catch (e) {
        logger.warn(`Невалидный JSON для сервера ${server.number}`, e);
        continue;
      }

      let server_online = 0;
      if (server.name == 'Vice-City') {
        // TODO
      } else if (launcher !== false) {
        let found = false;
        for (const [projectKey, serversList] of Object.entries(launcher)) {
          if (['arizona_staging', 'testRodinaMobile'].includes(projectKey)) {
            continue;
          }

          for (const s of serversList) {
            if (s.ip + ':' + s.port === server.address) {
              server_online = s.online;
              found = true;
              break;
            }
          }

          if (found) {
            break;
          }
        }

        if (!found) {
          logger.warn(`Сервер ${server.name} (${server.number}) не найден!`);
        }
      }

      const outdated = timeNow - data.update.time >= 600;

      try {
        await serversService.updateServerStatInfo(server.number, data.report, outdated ? 0 : data.count, server_online);
      } catch (err) {
        logger.error(`Ошибка обновления статистики сервера ${server.number}:`, err);
      }
    }
    logger.log(`Статистика серверов обновлена`);
  }
}

export default new UpdateServerStatsCron();

import logger from '~/logger';
import BaseCron from '~/structures/BaseCron';
import serversService from '~/services/servers.service';
import Shinoa from '~/structures/Shinoa';
import wait from '~/helpers/wait';

class UpdateServerStaffCron extends BaseCron {
  constructor() {
    super({
      data: {
        name: 'updateServerStaff',
        time: '0 */12 * * *', // Каждые 12 часов
        description: 'Обновление админ-состава серверов',
        startOnAppStart: false
      },
      settings: undefined,
      beforeExecute: []
    });
  }

  async cmd() {
    if (process.env.NODE_ENV === 'development') {
      return;
    }

    const servers = await serversService.getAllServers('Arizona RP');
    if (!servers.length) {
      return;
    }

    for (const server of servers) {
      if (server.name === 'Vice-City') {
        continue;
      }

      try {
        const staffData = await Shinoa.getAdminList(server.number);
        const data = staffData.data;

        if (Array.isArray(data?.data)) {
          const staff = data.data.map((admin: any) => ({
            nick: admin.name,
            lvl: admin.level
          }));
          await serversService.updateServerStaffInfo(server.number, staff);
          logger.log(`Состав сервера #${server.number} обновлён: ${staff.length} админов`);
        } else {
          logger.warn(`Некорректный ответ для сервера #${server.number}`);
        }
      } catch (err) {
        logger.error(`Ошибка обновления состава сервера #${server.number}:`, err);
      }

      await wait(10_000);
    }
  }
}

export default new UpdateServerStaffCron();

import { MessageContext } from 'vk-io';
import { getServers } from '~/constants';
import { IAuthServer, IDataAdmins } from '~/types';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import logger from '~/logger';
import authService from '~/services/auth.service';
import toolsService from '~/services/tools.service';

class AdminsCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'admins', description: 'Список администраторов в сети' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        specialAccess: { tech: 1 }
      }
    });
  }

  private async generateOutput(serverInfo: IAuthServer) {
    const data: IDataAdmins = JSON.parse(serverInfo.admins);
    const admins = data.data;

    const sortedAdmins = await Promise.all(
      Object.entries(admins)
        .sort(([, adminA], [, adminB]) => adminB.lvl - adminA.lvl)
        .map(async ([nick, admin]) => {
          let base_nick = admin.nick;
          let base_server = serverInfo.number;

          let match = base_nick.match(/^\[(\d+)\](.+)/);
          if (match) {
            base_server = parseInt(match[1], 10);
            base_nick = match[2];
          }

          const toolsStatus = await toolsService.isTools(base_nick, base_server);
          return `${toolsStatus} [${admin.lvl}] ${nick}${admin.lvl < 5 ? `${admin.recon != -1 ? '(👀)' : ''} - R: ${admin.rep}${admin.afk > 0 ? ` - AFK: ${admin.afk}` : ''}${admin.activ > 60 ? ` - A: ${admin.activ}` : ''}` : ''}`;
        })
    );
    return sortedAdmins.join('\n');
  }

  private async fetchAdmins(serverId: number) {
    try {
      const server = await authService.getServerById(serverId);
      if (!server) {
        return '⛔ | Сервер не найден';
      }

      const data: IDataAdmins = JSON.parse(server.admins);
      const admins = data.data;
      const usersWithAfkGreaterThanZero = Object.values(admins).filter((user) => user.afk > 0).length;

      const lastUpdate = Math.round((+new Date() - data.update.time * 1000) / 1000);
      if (lastUpdate > 600) {
        return '⛔ | Скорее всего на сервере никого нет, данные давно не обновлялись (10+ минут)';
      }

      return this.generateOutput(server)
        .then((formattedOutput) => {
          return [
            `📋 Администрация «${server.name}»`,
            `🟢 В сети: ${data.count} (AFK: ${usersWithAfkGreaterThanZero})`,
            `📨 Репорта в очереди: ${data.report}`,
            '',
            `${formattedOutput}`,
            '',
            `ℹ️ Обновил: ${data.update.admin} (${lastUpdate} с. назад)`
          ].join('\n');
        })
        .catch((error) => {
          logger.error(error);
          return '⛔ | Что-то пошло не так, сообщите разработчикам!';
        });
    } catch (error) {
      logger.error(error);
      return '⛔ | Что-то пошло не так, сообщите разработчикам!';
    }
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    let server = -1;
    let selfServer = -1;
    let canSearchOtherServer = false;

    const { techUser, adminUser } = ctx.userdata;
    if (techUser && techUser.access > 0) {
      canSearchOtherServer = techUser.access >= 4;
      selfServer = techUser.server;
      server = techUser.server;
    } else if (adminUser && adminUser.access > 0) {
      canSearchOtherServer = adminUser.access >= 5;
      selfServer = adminUser.server;
      server = adminUser.server;
    } else {
      await SendVK.warn(ctx, 'У вас недостаточно прав для использования этой команды!');
      return;
    }

    if (args && args[0]) {
      switch (args[0].toLowerCase()) {
        case '1000':
        case 'vc':
          server = 1000;
          break;
        case 'all':
        case '-1':
          server = -1;
          break;
        default:
          server = Number(args[0]);
          break;
      }

      if (isNaN(server) || server <= 0) {
        await SendVK.warn(ctx, 'Номер сервера указан неверно!');
        return;
      } else if (server !== selfServer && !canSearchOtherServer && server !== 1000) {
        await SendVK.warn(ctx, 'Ваш уровень доступа не позволяет смотреть чужие сервера!');
        return;
      }
    }

    if (server === -1) {
      const serverList = await getServers().then((server) => Object.keys(server).map(Number));
      if (serverList.length === 0) {
        await SendVK.danger(ctx, 'Ошибка при получении списка серверов...');
        return;
      }

      for (const n of serverList) {
        const adminList = await this.fetchAdmins(n);
        await ctx.send({
          message: adminList,
          disable_mentions: true,
          dont_parse_links: true
        });
      }
    } else {
      const adminList = await this.fetchAdmins(server);
      await ctx.send({
        message: adminList,
        disable_mentions: true,
        dont_parse_links: true
      });
    }
  }
}

export default new AdminsCommand();

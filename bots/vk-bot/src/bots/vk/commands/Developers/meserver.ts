import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import serversService from '~/services/servers.service';
import adminsService from '~/services/admins.service';

class MeServerCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'meserver',
        description: 'Изменить себе сервер'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 7,
        typeAccess: 'auth',
        aliases: [],
        devOnly: true,
        category: 'Developers',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не найдены в системе Arizona Admins!');
      return;
    }

    const [serverId] = args;
    if (!serverId || isNaN(parseInt(serverId))) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [server]`);
      return;
    }

    const server = await serversService.getServer(parseInt(serverId));
    if (!server) {
      await SendVK.danger(ctx, `Сервер №${serverId} не найден в Базе Данных!`);
      return;
    }

    await adminsService.updateServerId(ctx.senderId, server.id);
    await SendVK.success(ctx, `Сервер ${ctx.userdata.adminUser.nick} успешно изменен на ${server.servername} [№${serverId}]`);
  }
}

export default new MeServerCommand();

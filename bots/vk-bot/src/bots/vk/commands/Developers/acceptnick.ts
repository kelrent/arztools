import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import serversService from '~/services/servers.service';

class AcceptNickCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'acceptnick',
        description: 'Установить никнейм для выдачи аццепта'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 0,
        typeAccess: 'none',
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
    const [serverId, name] = args;
    if (!serverId || !name || isNaN(parseInt(serverId))) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [server] [nicknamed]`);
      return;
    }

    const server = await serversService.getServer(parseInt(serverId));
    if (!server) {
      await SendVK.danger(ctx, `Сервер №${serverId} не найден в Базе Данных!`);
      return;
    }

    await serversService.updateAcceptNick(server.id, name);
    await SendVK.success(ctx, `Серверу №${server.id} установлен ник для выдачи аццептов ${name} (Было: ${server.acceptnick ? server.acceptnick : 'не установлено'})`);
  }
}

export default new AcceptNickCommand();

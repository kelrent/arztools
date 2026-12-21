import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import techadminsService from '~/services/techadmins.service';
import pingUser from '~/helpers/pingUser';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import { TechAdmin } from '~/types/tech.types';
import { getServerInfo } from '~/constants';

class TechPingCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'techping', description: 'Упомянуть тех. администраторов сервера' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
        typeAccess: 'tech',
        aliases: ['texping'],
        devOnly: false,
        category: 'Tech',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const confs = await techadminsService.getAllConferences();
    if (!confs.some((conf) => conf.peerId === ctx.peerId)) {
      await SendVK.danger(ctx, 'Использовать эту команду можно только в беседах технического раздела');
      return;
    }

    const server = Number(args[0] ?? -1);
    const access = Number(args[1] ?? -1);

    if (isNaN(server) || isNaN(access)) {
      await SendVK.usage(ctx, `${ctx.userdata.sign}${ctx.userdata.cmdName} [сервер] [уровень доступа (0 = ВСЕ)]`);
      return;
    }

    if (isServerNumberInvalid(server, true, true, false)) {
      await SendVK.danger(ctx, 'Номер сервера указан неверно!');
      return;
    }

    const serverInfo = await getServerInfo(server);
    if (!serverInfo) {
      await SendVK.danger(ctx, `Сервера с ID ${server} не существует!`);
      return;
    }

    if (access !== 0 && TechAdmin[access] === undefined) {
      await SendVK.danger(ctx, 'Уровень доступа указан неверно!');
      return;
    }

    const usersToPing = [];

    const techs = await techadminsService.getTechAdmins(server);
    if (techs && techs.length > 0) {
      for (const tech of techs) {
        if (tech.access === access || access === 0) {
          usersToPing.push('@id' + tech.vkId);
        }
      }
    }

    ctx.deleteMessage({ delete_for_all: true }).catch(() => { });

    const pingExecutor = await pingUser(ctx.senderId, `${ctx.userdata.techUser?.nickname} (S: ${ctx.userdata.techUser?.server})`);
    await ctx.send(usersToPing.join(', ') + `\n\nВас упомянул: ${pingExecutor}`);
  }
}

export default new TechPingCommand();

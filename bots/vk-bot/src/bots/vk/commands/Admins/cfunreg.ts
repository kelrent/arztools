import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import conferenceService from '~/services/conference.service';
import serversService from '~/services/servers.service';

class CFUnRegCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'cfunreg',
        description: 'Удалить беседу из базы данных'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 5,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!args || !args.length) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ID беседы (0 - текущая)]`);
      return;
    }

    if (args[0] === '0') {
      if (!ctx.isChat) {
        await SendVK.danger(ctx, 'Данный диалог не является беседой!');
        return;
      }

      const config = await conferenceService.getConference(ctx.peerId - 2000000000);
      if (!config) {
        await SendVK.danger(ctx, 'Эта беседа и так не зарегистрирована!');
        return;
      }

      await conferenceService.deleteConference(ctx.peerId - 2000000000);
      await SendVK.success(ctx, 'Беседа удалена из базы данных!');
      return;
    }

    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    const id = +args[0];
    if (isNaN(id) || id <= 0) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ID беседы (0 - текущая)]`);
      return;
    }

    const conf = await conferenceService.getConference(id);
    if (!conf) {
      await SendVK.danger(ctx, `Беседа с ID ${id} не зарегистрирована!`);
      return;
    }

    const isStaff = ctx.userdata.adminUser.access >= 8;
    if (!isStaff && conf.server !== ctx.userdata.adminUser.server) {
      await SendVK.danger(ctx, 'Эта беседа не принадлежит вашему серверу!');
      return;
    }

    await conferenceService.deleteConference(id);
    const servername = await serversService.getServerName(conf.server);
    await SendVK.success(ctx, `Беседа «${conf.name}» удалена из базы данных сервера ${servername}!`);
  }
}

export default new CFUnRegCommand();

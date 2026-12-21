import { Keyboard } from 'vk-io';
import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import conferenceService from '~/services/conference.service';
import serversService from '~/services/servers.service';
import pingUser from '~/helpers/pingUser';

class AcceptCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'accept',
        description: 'Запрос доступа'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    if (ctx.userdata.adminUser.lvl <= 0) {
      await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      return;
    }

    const conference = await conferenceService.getConference(ctx.peerId - 2000000000);
    if (!conference) {
      await SendVK.danger(ctx, 'Данная беседа не привязана ни к одному из серверов!');
      return;
    }

    const serverId = ctx.userdata.adminUser.server ? ctx.userdata.adminUser.server : conference.server;

    if (serverId !== conference.server) {
      await SendVK.warn(ctx, `Запрашивать аццепт можно только в беседе своего сервера! [${serverId}/${conference.server}]`);
      return;
    }

    const servers = await serversService.getServer(conference.server);
    if (!servers) {
      await SendVK.warn(ctx, 'Сервер в базе данных не настроен!');
      return;
    }

    if (!servers.acceptnick) {
      await SendVK.warn(ctx, `Сервер №${conference.server} не привязан к системе аццептов Arizona Tools`);
      return;
    }

    const pingSender = await pingUser(ctx.senderId);

    await ctx.send({
      message: `👾 ${pingSender}, для запроса аццепта Вы должны запросить код на имя ${servers.acceptnick} через команду /queryacceptadmin (В ИГРЕ).\nВы выполнили это условие?`,
      keyboard: Keyboard.builder()
        .textButton({
          label: 'Да',
          payload: {
            command: 'requestaccept',
            category: 'main',
            type: 'yes',
            nickname: ctx.userdata.adminUser.nick,
            server: servers.id,
            vkId: ctx.senderId
          },
          color: 'positive'
        })
        .textButton({
          label: 'Нет',
          payload: {
            command: 'requestaccept',
            category: 'main',
            type: 'no',
            nickname: ctx.userdata.adminUser.nick,
            server: servers.id,
            vkId: ctx.senderId
          },
          color: 'negative'
        })
        .row()
        .inline(true)
    });
  }
}

export default new AcceptCommand();

import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import serversService from '~/services/servers.service';
import conferenceService from '~/services/conference.service';

class CFRegCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'cfreg', description: 'Зарегистрировать беседу в базе данных' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 5,
        typeAccess: 'admins'
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const cfreg_chat_id = ctx.peerId - 2_000_000_000;
    const [server, ...nameParts] = args;
    const name = nameParts.join(' ');
    if (!server || isNaN(parseInt(server)) || !name) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [номер сервера] [название]`);
      return;
    }

    const [conf, serverName] = await Promise.all([conferenceService.getConference(cfreg_chat_id), serversService.getServerName(parseInt(server))]);

    if (conf) {
      await SendVK.warn(ctx, 'Беседа уже зарегистрирована в Arizona Admins');
      return;
    }

    await conferenceService.createConference(cfreg_chat_id, parseInt(server), name);
    await SendVK.success(ctx, {
      message: `Беседа с названием \"${name}\" (Сервер: ${serverName}) успешно зарегистрирована в БД!\n\n💡 Редактировать функции беседы: /editcf`,
      payload: JSON.stringify({ cfreg_chat_id })
    });
  }
}

export default new CFRegCommand();

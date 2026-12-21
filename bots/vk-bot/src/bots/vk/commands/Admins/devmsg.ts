import { getRandomId } from 'vk-io';
import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import plural from '~/helpers/plural';
import conferenceService from '~/services/conference.service';
import logger from '~/logger';

class DevMsgCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'devmsg', description: 'Оповещение в беседу руководящей администрации' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 0,
        typeAccess: 'none',
        aliases: [],
        devOnly: true,
        category: 'Admins',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!args || !args.length || args.length < 1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [текст сообщения]`);
      return;
    }

    const message = args.slice(0).join(' ').trim();
    const conferences = await conferenceService.getConferenceOnlyChief();
    let success = 0;
    for (const conference of conferences) {
      try {
        await vk.client.api.messages.send({
          peer_id: conference.peer + 2000000000,
          random_id: getRandomId(),
          message: `${message}\n\n🗣 Оповещение от @id${ctx.senderId} (${ctx.userdata.vkName})`
        });
      } catch (error) {
        logger.error(error);
        await SendVK.warn(ctx, `Не удалось отправить сообщение в беседу ${conference.peer} (${conference.name})`);
      }
      success++;
    }

    await ctx.send(`💚 Оповещение в беседы руководителей серверов успешно доставлено в ${plural(success, 'беседу', 'беседы', 'бесед', true)}`);
  }
}

export default new DevMsgCommand();

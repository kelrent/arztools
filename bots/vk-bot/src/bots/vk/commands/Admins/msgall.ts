import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import conferenceService from '~/services/conference.service';
import { APIError, getRandomId } from 'vk-io';
import logger from '~/logger';
import adminsService from '~/services/admins.service';

class MsgAllCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'msgall', description: 'Оповещение в беседу всей администрации' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 4,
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
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    if (ctx.userdata.adminUser.lvl <= 0) {
      await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      return;
    }

    if (!args || !args.length || args.length < 1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [текст сообщения]`);
      return;
    }

    const adminsList = await adminsService.getAdminsByServer(ctx.userdata.adminUser.server);
    if (!adminsList.length) {
      await SendVK.danger(ctx, `Не найдено ни одно зарегистрированного пользователя`);
      return;
    }

    const message = args.slice(0).join(' ').trim();
    const pings = adminsList.map((a) => `@id${a.vkid}(ᅠ)`).join(' ');
    const conferences = await conferenceService.getConferenceAllAdmins(ctx.userdata.adminUser.server);
    let success = 0;

    for (const conference of conferences) {
      try {
        await vk.client.api.messages.send({
          peer_id: conference.peer + 2000000000,
          random_id: getRandomId(),
          message: `${message}\n\n⚡ Оповещение от @id${ctx.senderId} (${ctx.userdata.vkName}) ${pings}`
        });
        success++;
      } catch (error) {
        let errorMessage = 'Неизвестная ошибка';
        if (error instanceof APIError) {
          errorMessage = error.message;
        } else {
          logger.error(error);
        }

        await SendVK.warn(ctx, `Не удалось отправить сообщение в беседу ${conference.peer} (${conference.name})\nПричина: ${errorMessage}`);
      }
    }

    await ctx.send(`⚡ Оповещение всей администрации доставлено в ${success} из ${conferences.length} бесед(ы)`);
  }
}

export default new MsgAllCommand();

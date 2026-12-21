import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import logger from '~/logger';
import plural from '~/helpers/plural';
import toolsService from '~/services/tools.service';

class AllCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'all', description: 'Отправка уведомления пользователя' },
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
    const [server, ...messageParts] = args;
    const text = messageParts.join(' ');
    const oneMinuteAgo = Math.floor(Date.now() / 1000) - 60;

    if (!server || !text) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [сервер (или -1)] [текст]`);
      return;
    }

    try {
      const users = await toolsService.getUsersNotNull(oneMinuteAgo, Number(server));

      if (users.length <= 0) {
        await SendVK.danger(ctx, 'Сейчас на этом сервере нет ни одного пользователя в сети');
        return;
      }

      const developer = vk.developers[ctx.senderId];
      const newMessages = users.map((user) => ({
        sender: developer.name,
        receiver: user.id,
        text
      }));

      const result = await toolsService.createMessagesArray(newMessages);

      if (result) {
        await SendVK.success(ctx, `Сообщение отправлено ${users.length} ${plural(users.length, 'пользователю', 'пользователям', 'пользователям')}!`);
      } else {
        await SendVK.danger(ctx, 'Не удалось отправить сообщение..');
      }
    } catch (error) {
      logger.error(error);
      await SendVK.danger(ctx, 'Произошла ошибка при отправке сообщения.');
    }
  }
}

export default new AllCommand();

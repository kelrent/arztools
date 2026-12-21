import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import logger from '~/logger';
import toolsService from '~/services/tools.service';

class AnswerCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'answer', description: 'Отправить сообщение пользователю' },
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
    const [nickname, server, ...messageParts] = args;
    const text = messageParts.join(' ');

    if (!nickname || !server || !text) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [Nick_Name] [сервер] [текст]`);
      return;
    }

    try {
      const gameInfo = await toolsService.getUserByNickAndServer(nickname, Number(server));

      if (!gameInfo) {
        await SendVK.danger(ctx, 'Указанный аккаунт не найден..');
        return;
      }

      const developer = vk.developers[ctx.senderId];

      const newMessage = {
        sender: developer.name,
        receiver: gameInfo.auth_id,
        text
      };

      const result = await toolsService.createMessage(newMessage);

      if (result) {
        await SendVK.success(ctx, 'Сообщение успешно отправлено!');
      } else {
        await SendVK.danger(ctx, 'Не удалось отправить сообщение..');
      }
    } catch (error) {
      logger.error(error);
      await SendVK.danger(ctx, 'Произошла ошибка при отправке сообщения.');
    }
  }
}

export default new AnswerCommand();

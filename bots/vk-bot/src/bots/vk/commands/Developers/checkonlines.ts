import { MessageContext } from 'vk-io';
import logger from '~/logger';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import CheckerAdminOnlines from '~/bots/vk/crons/checkAdminOnlines';

class CheckOnlinesCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'checkonlines',
        description: 'Запустить проверку онлайна администраторов'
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

  protected async cmd(ctx: MessageContext): Promise<void> {
    await SendVK.success(ctx, 'Запуск проверки онлайна администраторов...');

    try {
      await CheckerAdminOnlines.execute();
      await SendVK.success(ctx, 'Проверка онлайна администраторов завершена!');
    } catch (error) {
      await SendVK.danger(ctx, 'Произошла ошибка при выполнении проверки онлайна администраторов');
      logger.error(error);
    }
  }
}

export default new CheckOnlinesCommand();

import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import { WELCOME_MESSAGE } from '~/constants';

class StartCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'start', description: 'Запуск бота в личном диалоге' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: false,
        category: 'Main',
        canUseInDirect: true,
        canUseInChats: false,
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    await ctx.reply(WELCOME_MESSAGE);
  }
}

export default new StartCommand();

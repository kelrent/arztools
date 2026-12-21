import { MessageContext } from 'vk-io';
import { WELCOME_MESSAGE } from '~/constants';
import BaseButton from '~/structures/BaseButton';

class StartButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'start', description: 'Начало' },
      beforeExecute: [],
      settings: {
        type: 'text',
        devOnly: false,
        category: 'Main',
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

export default new StartButton();

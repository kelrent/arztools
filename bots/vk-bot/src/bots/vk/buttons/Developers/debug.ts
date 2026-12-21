import BaseButton from '~/structures/BaseButton';
import { MessageEventContext } from 'vk-io';
import Shinoa from '~/structures/Shinoa';

class DebugButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'debug', description: 'Дебаг' },
      beforeExecute: [],
      settings: {
        type: 'callback',
        devOnly: false,
        category: 'Tech',
        cooldown: 5,
        disabled: false,
        access: 5,
        typeAccess: 'tech',
        logsCommand: true
      }
    });
  }

  protected async cmd(ctx: MessageEventContext): Promise<void> {
    ctx.send("Кнопка выполнена!");
  }
}

export default new DebugButton();

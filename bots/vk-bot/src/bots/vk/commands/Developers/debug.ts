import { KeyboardBuilder, MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';

class DebugCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'debug', description: 'Дебаг' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: true,
        category: 'Developers',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    ctx.reply('🐞 Багов не обнаружено!', {
      keyboard: new KeyboardBuilder()
        .inline()
        .callbackButton({
          label: "Debug",
          payload: {
            command: 'debug',
          }
        })
    });
  }
}

export default new DebugCommand();

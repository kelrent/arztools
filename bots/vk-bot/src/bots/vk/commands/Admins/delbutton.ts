import { MessageContext } from 'vk-io';
import { VKKeyboard } from '~/types';
import keyboardsService from '~/services/keyboards.service';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';

class DelButtonCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'delbutton',
        description: 'Удалить кнопку'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 4,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const keyboards = await keyboardsService.getKeyboardByPeerId(ctx.peerId);
    if (!keyboards || !keyboards.keyboard) {
      await SendVK.danger(ctx, 'Не найдено кнопок в Базе Данных!');
      return;
    }

    const keyboard = (keyboards.keyboard as VKKeyboard) || {
      buttons: [[]]
    };

    if (!keyboard.buttons.length) {
      await SendVK.danger(ctx, 'Не найдены кнопки!');
      return;
    }

    for (const row of keyboard.buttons) {
      for (const button of row) {
        if (button.action.payload.cfbuttonname) {
          button.action.payload = {
            command: 'delkb',
            kbname: button.action.payload.cfbuttonname
          };
        }
      }
    }

    await keyboardsService.updateStatusKeyboard(keyboards.id, true);

    await ctx.send({
      message: 'Нажмите на кнопку, которую нужно удалить!',
      keyboard: JSON.stringify(keyboard)
    });
  }
}

export default new DelButtonCommand();

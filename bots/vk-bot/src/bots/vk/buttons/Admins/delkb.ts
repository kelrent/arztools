import { MessageContext, Keyboard } from 'vk-io';
import { VKKeyboard } from '~/types';
import BaseButton from '~/structures/BaseButton';
import SendVK from '~/structures/SendVK';
import keyboardsService from '~/services/keyboards.service';

class DelKbButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'delkb', description: 'Удалить кнопку' },
      beforeExecute: [],
      settings: {
        type: 'text',
        devOnly: false,
        category: 'Admins',
        cooldown: 5,
        disabled: false,
        access: 4,
        typeAccess: 'admins'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const kbNameToDelete = ctx.messagePayload['kbname'];

    if (!kbNameToDelete) {
      await SendVK.danger(ctx, 'Не указано имя кнопки для удаления!');
      return;
    }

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

    let buttonFound = false;
    keyboard.buttons = keyboard.buttons.map((row) => {
      return row.filter((button) => {
        if (button.action.payload.cfbuttonname === kbNameToDelete) {
          buttonFound = true;
          return false;
        }

        return true;
      });
    });
    if (!buttonFound) {
      await SendVK.danger(ctx, `Кнопка с именем "${kbNameToDelete}" не найдена!`);
      return;
    }

    keyboard.buttons = keyboard.buttons.filter((row) => row.length > 0);
    await keyboardsService.updateKeyboard(keyboards.id, keyboard);
    if (keyboard.buttons.length === 0 || keyboard.buttons.every((row) => row.length === 0)) {
      await ctx.send({
        message: `✅ | Кнопка "${kbNameToDelete}" успешно удалена!`,
        keyboard: Keyboard.builder().oneTime().inline(false).toString()
      });
    } else {
      await ctx.send({
        message: `✅ | Кнопка "${kbNameToDelete}" успешно удалена!`,
        keyboard: JSON.stringify(keyboard)
      });
    }
  }
}

export default new DelKbButton();

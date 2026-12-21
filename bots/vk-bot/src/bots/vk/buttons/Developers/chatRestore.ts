import { APIError, getRandomId, Keyboard } from 'vk-io';
import { MessageContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import vk from '~/bots/vk';
import SendVK from '~/structures/SendVK';

class ChatRestoreButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'chatRestore', description: 'Баг репорт' },
      beforeExecute: [],
      settings: {
        type: 'text',
        devOnly: false,
        category: 'Developers',
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const keyboard = Keyboard.builder()
      .textButton({
        label: '🏃‍♂️ Выйти из чата',
        payload: {
          command: 'chatLeave',
          peerId: ctx.messagePayload['peerId']
        },
        color: 'negative'
      })
      .inline(true)
      .row();
    try {
      await vk.client.api.messages.send({
        peer_id: ctx.messagePayload['peerId'] + 2_000_000_000,
        message: '👋',
        random_id: getRandomId()
      });
      await SendVK.success(ctx, 'Успешное возвращение в беседу!', {
        keyboard
      });
    } catch (error) {
      if (error instanceof APIError) {
        await SendVK.danger(ctx, `Ошибка возвращения: ${error.message}`);
        return;
      }
    }
  }
}

export default new ChatRestoreButton();

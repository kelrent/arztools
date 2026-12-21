import { APIError, Keyboard } from 'vk-io';
import { MAIN_GROUP_ID } from '~/envs';
import { MessageContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import vk from '~/bots/vk';
import SendVK from '~/structures/SendVK';

class ChatLeaveButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'chatLeave', description: 'Баг репорт' },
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
        label: '🗿 Вернуться обратно',
        payload: {
          command: 'chatRestore',
          peerId: ctx.messagePayload['peerId']
        },
        color: 'secondary'
      })
      .inline(true)
      .row();
    try {
      await vk.client.api.messages.removeChatUser({
        chat_id: ctx.messagePayload['peerId'],
        member_id: MAIN_GROUP_ID
      });
      await SendVK.success(ctx, 'Успешый выход из беседы!', {
        keyboard
      });
    } catch (error) {
      if (error instanceof APIError) {
        await SendVK.danger(ctx, `Ошибка выхода: ${error.message}`);
        return;
      }
    }
  }
}

export default new ChatLeaveButton();

import { APIError, Keyboard } from 'vk-io';
import { MessageContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import vk from '~/bots/vk';
import SendVK from '~/structures/SendVK';

class ChatInfoButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'chatInfo', description: 'Получить информацию о чате' },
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
          peerId: ctx.messagePayload['peerId'] - 2_000_000_000
        },
        color: 'negative'
      })
      .inline(true)
      .row();

    try {
      const infoPeer = await vk.client.api.messages.getConversationsById({
        peer_ids: ctx.messagePayload['peerId'],
        extended: 1
      });
      if (infoPeer.items.length === 0) {
        await SendVK.danger(ctx, 'У бота нет доступа к информации о чате', {
          keyboard
        });
        return;
      }

      const chatSettings = infoPeer.items[0].chat_settings;
      await ctx.reply({
        message: [`Название: ${chatSettings.title}`, `Кол-во участников: ${chatSettings.members_count}`, `Создатель: @id${chatSettings.owner_id}`].join('\n'),
        keyboard
      });
    } catch (error) {
      if (error instanceof APIError) {
        await SendVK.danger(ctx, `Ошибка выполнения запроса: ${error.message}`, {
          keyboard
        });

        return;
      }
    }
  }
}

export default new ChatInfoButton();

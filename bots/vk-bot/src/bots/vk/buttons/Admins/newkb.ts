import { Keyboard } from 'vk-io';
import { MessageContext } from 'vk-io';
import keyboardsService from '~/services/keyboards.service';
import BaseButton from '~/structures/BaseButton';

interface VKKeyboard {
  buttons: Array<
    Array<{
      action: {
        type: string;
        label: string;
        payload: {
          cfbuttonname: string;
        };
      };
      color: string;
    }>
  >;
}

class NewKeyBoardButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'newkb', description: 'Добавить кнопку' },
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
    if (ctx.messagePayload['type'] === 0) {
      const keyboard = Keyboard.builder()
        .textButton({
          label: '1',
          payload: {
            command: 'newkb',
            type: 1,
            color: ctx.messagePayload['color'],
            text: ctx.messagePayload['text'],
            position: 1
          },
          color: Keyboard.SECONDARY_COLOR
        })
        .textButton({
          label: '2',
          payload: {
            command: 'newkb',
            type: 1,
            color: ctx.messagePayload['color'],
            text: ctx.messagePayload['text'],
            position: 2
          },
          color: Keyboard.SECONDARY_COLOR
        })
        .textButton({
          label: '3',
          payload: {
            command: 'newkb',
            type: 1,
            color: ctx.messagePayload['color'],
            text: ctx.messagePayload['text'],
            position: 3
          },
          color: Keyboard.SECONDARY_COLOR
        })
        .textButton({
          label: '4',
          payload: {
            command: 'newkb',
            type: 1,
            color: ctx.messagePayload['color'],
            text: ctx.messagePayload['text'],
            position: 4
          },
          color: Keyboard.SECONDARY_COLOR
        })
        .textButton({
          label: '5',
          payload: {
            command: 'newkb',
            type: 1,
            color: ctx.messagePayload['color'],
            text: ctx.messagePayload['text'],
            position: 5
          },
          color: Keyboard.SECONDARY_COLOR
        })
        .row()
        .inline(true);

      await ctx.send({
        message: `Выберите ряд, в котором будет располагаться кнопка \"${ctx.messagePayload['text']}\"`,
        keyboard: keyboard
      });
      return;
    }

    if (ctx.messagePayload['type'] === 1) {
      const peerId = ctx.peerId;
      const position = ctx.messagePayload['position'] - 1;
      const conferenceKeyboard = await keyboardsService.getKeyboardByPeerId(ctx.peerId);

      const newButton = {
        action: {
          type: 'text',
          label: ctx.messagePayload['text'],
          payload: {
            cfbuttonname: ctx.messagePayload['text']
          }
        },
        color: ctx.messagePayload['color']
      };

      let keyboard: VKKeyboard;
      if (conferenceKeyboard) {
        let jd: VKKeyboard = (conferenceKeyboard.keyboard as VKKeyboard) || {
          buttons: [[]]
        };
        if (!Array.isArray(jd.buttons)) {
          jd = { buttons: [[]] };
        }

        if (!jd.buttons[position]) {
          const emptyRowIndex = jd.buttons.findIndex((row) => row.length === 0);

          if (emptyRowIndex !== -1) {
            jd.buttons[emptyRowIndex].push(newButton);
          } else {
            jd.buttons.push([newButton]);
          }
        } else {
          jd.buttons[position].push(newButton);
        }

        keyboard = jd;
        await keyboardsService.updateKeyboard(conferenceKeyboard.id, jd);
      } else {
        keyboard = { buttons: [[newButton]] };
        await keyboardsService.createKeyboard(peerId, keyboard);
      }

      await ctx.send({
        message: `Кнопка "${ctx.messagePayload['text']}" успешно добавлена!`,
        keyboard: JSON.stringify(keyboard)
      });
    }
  }
}

export default new NewKeyBoardButton();

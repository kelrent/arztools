import { getRandomId, Keyboard } from 'vk-io';
import { MessageContext } from 'vk-io';
import keyboardsService from '~/services/keyboards.service';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';

class AddButtonCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'addbutton',
        description: 'Добавить кнопку'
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

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!args || !args.length || args.length < 1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [/command]`);
      return;
    }

    const keyboards = await keyboardsService.getKeyboardByPeerId(ctx.peerId);

    const isNewButton = keyboards ? !keyboards.isDeleted : true;
    if (!isNewButton) {
      await SendVK.danger(ctx, 'Запущен процесс удаления кнопки, нельзя создать новую!');
      return;
    }

    const commandArgs = args.slice(0).join(' ').trim();

    if (commandArgs.length > 40) {
      await SendVK.danger(ctx, 'Слишком длинная команда, используйте не более 40 символов!');
      return;
    }

    const keyboard = Keyboard.builder()
      .textButton({
        label: 'Основная',
        payload: {
          command: 'newkb',
          type: 0,
          color: 'primary',
          text: commandArgs,
          position: null
        },
        color: Keyboard.PRIMARY_COLOR
      })
      .textButton({
        label: 'Обычная',
        payload: {
          command: 'newkb',
          type: 0,
          color: 'secondary',
          text: commandArgs,
          position: null
        },
        color: Keyboard.SECONDARY_COLOR
      })
      .textButton({
        label: 'Зеленая',
        payload: {
          command: 'newkb',
          type: 0,
          color: 'positive',
          text: commandArgs,
          position: null
        },
        color: Keyboard.POSITIVE_COLOR
      })
      .textButton({
        label: 'Красная',
        payload: {
          command: 'newkb',
          type: 0,
          color: 'negative',
          text: commandArgs,
          position: null
        },
        color: Keyboard.NEGATIVE_COLOR
      })
      .row()
      .inline(true);

    await ctx.send({
      message: `Выберите цвет для кнопки "${commandArgs}"`,
      random_id: getRandomId(),
      keyboard: keyboard
    });
  }
}

export default new AddButtonCommand();

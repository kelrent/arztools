import { MessageContext } from 'vk-io';
import keyboardsService from '~/services/keyboards.service';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';

class ActiveButtonCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'activebutton', description: 'Вывод активных кнопок' },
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
    if (!keyboards) {
      await SendVK.danger(ctx, 'Не найдено кнопок в Базе Данных!');
      return;
    }

    if (keyboards.isDeleted) {
      await SendVK.danger(ctx, 'Запущен процесс удалении кнопки, нельзя создать новую! Введите команду /delbutton');
      return;
    }

    if (!keyboards.keyboard || typeof keyboards !== 'object') {
      await SendVK.danger(ctx, 'Не получен массив кнопок из БД!');
      return;
    }

    await ctx.send({
      message: 'Список кнопок из бд успешно добавлен!',
      disable_mentions: true,
      keyboard: JSON.stringify(keyboards.keyboard)
    });
  }
}

export default new ActiveButtonCommand();

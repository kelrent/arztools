import BaseButton from '~/structures/BaseButton';
import abortService from '~/services/abort.service';
import { MessageEventContext } from 'vk-io';
import vk from '~/bots/vk';

class AbortButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'abort', description: 'Отменить активную операцию' },
      beforeExecute: [],
      settings: {
        type: 'callback',
        devOnly: false,
        category: 'Main',
        cooldown: 1,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageEventContext): Promise<void> {
    const key: string = ctx.eventPayload?.key;
    if (!key) {
      await vk.snackbar(ctx, '❌ Ошибка валидации данных');
      return;
    }

    if (!key.startsWith(`${ctx.userId}_`) && !vk.isDeveloper(ctx.userId)) {
      await vk.snackbar(ctx, '☝️ Вы не можете отменить чужую операцию');
      return;
    }

    const result = abortService.abortOperation(key);
    if (result) {
      await vk.snackbar(ctx, `✅ Операция отменена`);
    } else {
      await vk.snackbar(ctx, 'ℹ️ Эта операция уже отменена');
    }
  }
}

export default new AbortButton();

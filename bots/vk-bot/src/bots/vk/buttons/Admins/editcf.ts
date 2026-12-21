import { MessageContext } from 'vk-io';
import { editcfTypes } from '~/types';
import BaseButton from '~/structures/BaseButton';
import SendVK from '~/structures/SendVK';
import conferenceService from '~/services/conference.service';

class EditCFButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'editcf', description: 'Редактирование функций беседы' },
      beforeExecute: [],
      settings: {
        type: 'text',
        devOnly: false,
        category: 'Admins',
        cooldown: 5,
        disabled: false,
        access: 5,
        typeAccess: 'admins'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const conf = await conferenceService.getConference(ctx.peerId - 2_000_000_000);
    if (!conf) {
      await SendVK.warn(ctx, `Эта беседа не зарегистрирована!`);
      return;
    }

    const new_status = !conf[ctx.messagePayload.type as keyof typeof conf];
    await conferenceService.updateConferenceInBoolean(conf.id, ctx.messagePayload.type, new_status);

    const typeName = editcfTypes[ctx.messagePayload.type];
    const typeText = new_status ? 'включена' : 'отключена';
    await SendVK.success(ctx, `Функция «${typeName}» была ${typeText}`);
  }
}

export default new EditCFButton();

import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import conferenceService from '~/services/conference.service';

class CFAccessCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'cfaccess', description: 'Установка доступа в беседе' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 5,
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
    const conference = await conferenceService.getConference(ctx.peerId - 2000000000);
    if (!conference) {
      await SendVK.danger(ctx, 'Беседа не зарегистрирована (/cfreg)!');
      return;
    }

    const level: string | number = parseInt(args[0]);
    if (!level || isNaN(level) || level < 0 || level > 8) {
      await SendVK.usage(
        ctx,
        `${ctx.userdata.cmdOnly} [0-8]\nТекущее значение: ${conference.access}\n\nЧто это значит?\n- При добавлении нового пользователя в беседу система автоматически повысит его уровень доступа до указанного, если текущий уровень доступа пользователя ниже заданного`
      );
      return;
    }

    if (level > Number(ctx.userdata.adminUser?.access)) {
      await SendVK.danger(ctx, 'Нельзя установить доступ выше своего!');
      return;
    }

    await conferenceService.updateAccessById(conference.id, level);
    await SendVK.success(ctx, `Беседе успешно установлена авто-выдача ${level} доступа (было: ${conference.access})`);
  }
}

export default new CFAccessCommand();

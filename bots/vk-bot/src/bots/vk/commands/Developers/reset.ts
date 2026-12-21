import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import authService from '~/services/auth.service';

class ResetCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'reset', description: 'Сбросить VK / Discord / Pass пользователю' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 0,
        typeAccess: 'none',
        aliases: [],
        devOnly: true,
        category: 'Developers',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const user = args[0];
    const type = args[1];

    if (!user || !type || !['vk', 'discord', 'pass'].includes(type.toLowerCase())) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ user: login / id ] [ discord / vk / pass ]`);
      return;
    }

    const authUser = await authService.getUserByIdOrLogin(user);
    if (!authUser) {
      await SendVK.danger(ctx, 'Пользователь не найден!');
      return;
    }

    if (type === 'vk') {
      await authService.resetUserVk(authUser.id);
      await SendVK.success(ctx, `VK пользователя (${authUser.login}) отвязан!`);
    } else if (type === 'discord') {
      await authService.resetUserDiscord(authUser.id);
      await SendVK.success(ctx, `Discord пользователя (${authUser.login}) отвязан!`);
    } else if (type === 'pass') {
      await authService.resetUserPass(authUser.id);
      await SendVK.success(ctx, `Пароль пользователя (${authUser.login}) сброшен!`);
    }
  }
}

export default new ResetCommand();

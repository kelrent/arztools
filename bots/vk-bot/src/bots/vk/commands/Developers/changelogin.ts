import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import authService from '~/services/auth.service';

class ChangeLoginCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'changelogin', description: 'Сменить логин пользователю' },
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
    const [loginOrId, newLogin] = args;

    if (!loginOrId || !newLogin) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [login/id] [new login]`);
      return;
    }

    if (newLogin.length < 1 || newLogin.length > 15) {
      await SendVK.warn(ctx, 'Логин должен быть от 1 до 15 символов');
      return;
    }

    const authUser = await authService.getUserByIdOrLogin(loginOrId);
    if (!authUser) {
      await SendVK.danger(ctx, 'Пользователь не найден!');
      return;
    }

    await authService.updateLogin(authUser.id, newLogin);
    await SendVK.success(ctx, `Логин пользователя ${authUser.login}[${authUser.id}] изменён на ${newLogin}`);
  }
}

export default new ChangeLoginCommand();

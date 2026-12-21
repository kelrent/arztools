import { MessageContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import authService from '~/services/auth.service';

class AuthUnbanButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'authUnban', description: 'Баг репорт' },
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
    const authId = ctx.messagePayload['id'];

    const user = await authService.getUserById(authId);
    if (!user) {
      await SendVK.warn(ctx, 'Пользователь не найден');
      return;
    }

    await authService.unbanUser(authId);
    await vk.userBot.api.groups
      .unban({
        group_id: 194816526,
        owner_id: Number(user.vk_id)
      })
      .catch(() => { });
    await SendVK.success(ctx, `Администратор [id${ctx.senderId}|${ctx.userdata.vkName}] разблокировал пользователя [id${user.vk_id}|${user.vk_name || 'Неизвестно'}]`);
  }
}

export default new AuthUnbanButton();

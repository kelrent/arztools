import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import logger from '~/logger';
import getMemberId from '~/helpers/getUserIdByScreenName';
import authService from '~/services/auth.service';
import toolsService from '~/services/tools.service';
import pingUser from '~/helpers/pingUser';
import { dateToSQL } from '~/helpers/dateFormatHelper';

class DeactivateCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'deactivate', description: 'Деактивировать аккаунт (Auth)' },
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

  private readonly deactivateTime = -1;
  private readonly deactivateReason = 'Аккаунт деактивирован';

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    let memberId: string | number | undefined = ctx.hasReplyMessage ? ctx.replyMessage?.senderId : await getMemberId(args[0] || '');
    if (memberId === -1 || !memberId) {
      memberId = args[0];
    }

    if (!memberId) {
      await SendVK.usage(
        ctx,
        `${ctx.userdata.cmdOnly} [auth_id / vk / discord_id]\n\n💡 Деактивированный пользователь не сможет использовать скрипты на любых проектах, а так же потеряет доступ к сайту`
      );
      return;
    }

    const authUser = await authService.findUser(memberId);
    if (!authUser) {
      await SendVK.warn(ctx, 'Такой пользователь не найден!');
      return;
    }

    if (authUser.ban_until === this.deactivateTime && authUser.ban_reason === this.deactivateReason) {
      await ctx.reply('⚠️ Пользователь уже деактивирован');
      return;
    }

    try {
      await toolsService.resetAuth(authUser.id);
      await authService.updateUser(authUser.id, {
        vk_id: null,
        vk_name: null,
        ds_id: null,
        ds_name: null,
        ban_until: this.deactivateTime,
        ban_reason: this.deactivateReason,
        updated: dateToSQL(new Date())
      });

      await ctx.send(`🪦 Администратор ${await pingUser(ctx.senderId)} деактивировал пользователя ${authUser.login} (ID: ${authUser.id})`);
    } catch (error) {
      logger.error(error);
      await SendVK.danger(ctx, 'Не удалось деактивировать пользователя');
    }
  }
}

export default new DeactivateCommand();

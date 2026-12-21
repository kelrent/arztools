import { Keyboard } from 'vk-io';
import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import authService from '~/services/auth.service';
import { dateToHuman } from '~/helpers/dateFormatHelper';

class UnBanCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'unban',
        description: 'Снятие блокировки пользователю'
      },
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
    let memberId: string | number | undefined = ctx.hasReplyMessage ? ctx.replyMessage?.senderId : await getMemberId(args[0] || '');
    if (memberId === -1 || !memberId) {
      memberId = args[0];
    }

    if (!memberId || memberId === -1) {
      await SendVK.usage(
        ctx,
        `${ctx.userdata.cmdOnly} [auth_id / vk / discord_id] [причина]\n\n💡 Заблокированный пользователь не сможет использовать скрипты на любых проектах, а так же потеряет доступ к сайту`
      );
      return;
    }

    const authUser = await authService.findUser(memberId);
    if (!authUser) {
      await SendVK.warn(ctx, 'Такой пользователь не найден!');
      return;
    }

    const button = Keyboard.builder()
      .textButton({
        label: '🔑 Разблокировать',
        payload: {
          command: 'authUnban',
          id: authUser.id
        },
        color: Keyboard.SECONDARY_COLOR
      })
      .inline(true)
      .row();
    if (authUser.ban_until != 0) {
      const untilDate = authUser.ban_until < 0 ? 'навсегда' : 'до ' + dateToHuman(new Date(authUser.ban_until * 1000));
      await ctx.reply(['⚠️ Пользователь уже заблокирован:', '', `Причина: ${authUser.ban_reason}`, `Длительность: ${untilDate}`].join('\n'), {
        keyboard: button
      });
      return;
    } else {
      await SendVK.warn(ctx, 'Этот пользователь не заблокирован!');
      return;
    }
  }
}

export default new UnBanCommand();

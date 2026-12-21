import { Keyboard } from 'vk-io';
import { MessageContext } from 'vk-io';
import getFullNameById from '~/helpers/getFullNameById';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import logger from '~/logger';
import getMemberId from '~/helpers/getUserIdByScreenName';
import vk from '~/bots/vk';
import authService from '~/services/auth.service';
import { dateToHuman } from '~/helpers/dateFormatHelper';

class BanCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'ban', description: 'Выдача блокировки' },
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

    if (!memberId) {
      await SendVK.usage(
        ctx,
        `${ctx.userdata.cmdOnly} [auth_id / vk / discord_id] [дни/-1] [причина]\n\n💡 Заблокированный пользователь не сможет использовать скрипты на любых проектах, а так же потеряет доступ к сайту`
      );
      return;
    }

    const name = (await getFullNameById(+memberId)).name || 'Пользователь';

    if (memberId === ctx.senderId) {
      await SendVK.danger(ctx, 'Вы не можете заблокировать себя!');
      return;
    }

    const reason = args
      .slice(ctx.hasReplyMessage ? 1 : 2)
      .join(' ')
      .trim();
    if (!reason) {
      await SendVK.usage(
        ctx,
        `${ctx.userdata.cmdOnly} [auth_id / vk / discord_id] [дни/-1] [причина]\n\n💡 Заблокированный пользователь не сможет использовать скрипты на любых проектах, а так же потеряет доступ к сайту`
      );
      return;
    }

    const days = Number(ctx.hasReplyMessage ? args[0] : args[1]);
    if (!days || isNaN(days)) {
      await SendVK.usage(
        ctx,
        `${ctx.userdata.cmdOnly} [auth_id / vk / discord_id] [дни/-1] [причина]\n\n💡 Заблокированный пользователь не сможет использовать скрипты на любых проектах, а так же потеряет доступ к сайту`
      );
      return;
    }

    const until = days < 0 ? -1 : (Date.now() + days * 86400000) / 1000;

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

    if (authUser.ban_until < 0 || (authUser.ban_until > 0 && until < authUser.ban_until)) {
      const untilDate = authUser.ban_until < 0 ? 'навсегда' : 'до ' + dateToHuman(new Date(authUser.ban_until * 1000));
      await ctx.reply(['⚠️ Пользователь уже заблокирован:', '', `Причина: ${authUser.ban_reason}`, `Длительность: ${untilDate}`].join('\n'), {
        keyboard: button
      });
      return;
    }

    try {
      const blocked = await authService.updateBlock(authUser.id, until, reason);
      await vk.userBot.api.groups.ban({
        group_id: 194816526,
        owner_id: +memberId,
        reason: 0,
        comment: reason
      });
      if (blocked) {
        await ctx.send(`💚 Администратор [id${ctx.senderId}|${ctx.userdata.vkName}] заблокировал пользователя [id${memberId}|${name}]`);
      }

      await vk.client.api.messages.removeChatUser({
        chat_id: ctx.peerId - 2000000000,
        member_id: +memberId
      });
    } catch (error) {
      logger.error(error);
      await SendVK.danger(ctx, 'Не удалось заблокировать или кикнуть пользователя');
    }
  }
}

export default new BanCommand();

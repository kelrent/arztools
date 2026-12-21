import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import getMemberId from '~/helpers/getUserIdByScreenName';
import userService from '~/services/vkuser.service';
import moderationService from '~/services/moderation.service';
import pingUser from '~/helpers/pingUser';
import unmuteUserVK from '~/helpers/unmuteUserVK';

class UnmuteCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'unmute',
        description: 'Разрешить писать в чат пользователю'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: moderationService.ACCESS_MODER_ONLY,
        typeAccess: 'moderation',
        aliases: [],
        devOnly: false,
        category: 'Moderation',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const memberId = ctx.hasReplyMessage ? ctx.replyMessage?.senderId : await getMemberId(args[0] || '');

    if (!memberId || memberId === -1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ @link / reply ]`);
      return;
    }

    if (memberId === ctx.senderId) {
      await SendVK.danger(ctx, 'Нельзя использовать на себя');
      return;
    }

    if (!vk.isDeveloper(ctx.senderId)) {
      const isOtherModerator = await userService.isModerator(memberId);
      if (isOtherModerator) {
        await SendVK.danger(ctx, 'Вы не можете размутить другого модератора беседы');
        return;
      }

      const hasLimit = await moderationService.hasLimitOf(ctx.senderId, 'UNMUTE');
      if (hasLimit) {
        await SendVK.danger(ctx, 'Вы достигли лимита использования этой команды за сутки');
        return;
      }
    }

    const muteResult = await unmuteUserVK(ctx.peerId, memberId);
    if (!muteResult.success) {
      await SendVK.danger(ctx, 'Не удалось снять мут этому пользователю!');
      return;
    }

    await moderationService.logModerationAction('UNMUTE', ctx.senderId, ctx.peerId - 2_000_000_000, memberId);

    const pingModerator = await pingUser(ctx.senderId, undefined, 'Nom');
    const pingMember = await pingUser(memberId, undefined, 'Dat');

    await ctx.send({
      message: `🗣️ Модератор чата ${pingModerator} разрешил писать в чат ${pingMember}`,
      disable_mentions: true
    });
  }
}

export default new UnmuteCommand();

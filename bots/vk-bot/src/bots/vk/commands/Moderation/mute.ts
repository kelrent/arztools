import { MessageContext } from 'vk-io';
import pingUser from '~/helpers/pingUser';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import getMemberId from '~/helpers/getUserIdByScreenName';
import userService from '~/services/vkuser.service';
import moderationService from '~/services/moderation.service';
import getFormattedTime from '~/helpers/getFormattedTime';
import isAdmin from '~/helpers/isAdmin';
import muteUserVK from '~/helpers/muteUserVK';

class MuteCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'mute',
        description: 'Запретить писать в чат пользователю'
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
    const time = ctx.hasReplyMessage ? Number(args[0] || -1) : Number(args[1] || -1);

    if (!memberId || memberId === -1 || time < 0) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ @link / reply ] [ кол-во минут (0 = навсегда) ]`);
      return;
    }

    if (await isAdmin(memberId, ctx.peerId)) {
      await SendVK.danger(ctx, 'Нельзя выдать мут администратору беседы');
      return;
    }

    if (memberId === ctx.senderId) {
      await SendVK.danger(ctx, 'Нельзя использовать на себя');
      return;
    }

    if (!vk.isDeveloper(ctx.senderId)) {
      const isOtherModerator = await userService.isModerator(memberId);
      if (isOtherModerator) {
        await SendVK.danger(ctx, 'Вы не можете замутить другого модератора беседы');
        return;
      }

      const hasLimit = await moderationService.hasLimitOf(ctx.senderId, 'MUTE');
      if (hasLimit) {
        await SendVK.danger(ctx, 'Вы достигли лимита использования этой команды за сутки');
        return;
      }
    }

    const muteResult = await muteUserVK(ctx.peerId, memberId, time > 0 ? time * 60 : undefined);
    if (!muteResult.success) {
      await SendVK.danger(ctx, 'Не удалось выдать мут этому пользователю!');
      return;
    }

    await moderationService.logModerationAction('MUTE', ctx.senderId, ctx.peerId - 2_000_000_000, memberId, time > 0 ? `for ${time} min` : 'forever');

    const dateUntil = new Date(Date.now() + time * 60000);
    const timeUntil = time > 0 ? getFormattedTime(dateUntil) : 'навсегда';
    const pingModerator = await pingUser(ctx.senderId, undefined, 'Nom');
    const pingMember = await pingUser(memberId, undefined, 'Dat');

    const answerMessage =
      time === 0 ? `🔇 Модератор чата ${pingModerator} ${timeUntil} запретил писать в чат ${pingMember}` : `🔇 Модератор чата ${pingModerator} запретил писать в чат ${pingMember} до ${timeUntil}`;

    await ctx.send({
      message: answerMessage,
      disable_mentions: true
    });
  }
}

export default new MuteCommand();

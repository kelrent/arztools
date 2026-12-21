import { APIError } from 'vk-io';
import { MessageContext } from 'vk-io';
import pingUser from '~/helpers/pingUser';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import getMemberId from '~/helpers/getUserIdByScreenName';
import userService from '~/services/vkuser.service';
import moderationService from '~/services/moderation.service';

class KickCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'kick',
        description: 'Исключить пользователя из беседы'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 4,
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

    const admin = ctx.userdata.adminUser;
    const isModerator = !admin && ctx.userdata.botUser?.isModerator;

    if (memberId === ctx.senderId) {
      await SendVK.danger(ctx, 'Нельзя использовать на себя');
      return;
    }

    const isMemberModerator = await userService.isModerator(memberId);

    if (!vk.isDeveloper(ctx.senderId) && isModerator) {
      if (isMemberModerator) {
        await SendVK.danger(ctx, 'Вы не можете исключить другого модератора беседы');
        return;
      }

      const hasLimit = await moderationService.hasLimitOf(ctx.senderId, 'KICK');
      if (hasLimit) {
        await SendVK.danger(ctx, 'Вы достигли лимита использования этой команды за сутки');
        return;
      }
    }

    try {
      await vk.client.api.messages.removeChatUser({
        chat_id: ctx.peerId - 2000000000,
        member_id: memberId
      });
    } catch (error) {
      if (error instanceof APIError) {
        await SendVK.danger(ctx, `Не удалось исключить пользователя\nПричина: ${error.message}`);
      } else {
        await SendVK.danger(ctx, `Ошибка исключения пользователя`);
      }

      return;
    }

    await moderationService.logModerationAction('KICK', ctx.senderId, ctx.peerId - 2_000_000_000, memberId);

    const role = isModerator ? 'Модератор чата' : 'Администратор';
    const pingModerator = await pingUser(ctx.senderId, ctx.userdata.vkName);
    const pingMember = await pingUser(memberId, undefined, 'Acc');

    await ctx.send({
      message: `📛 ${role} ${pingModerator} исключил из беседы ${pingMember}`,
      disable_mentions: true
    });

    if (isMemberModerator) {
      const pingMember = await pingUser(memberId);
      await moderationService.fireModerator(memberId);
      await ctx.send({
        message: `💥 ${pingMember} автоматически снят с поста модератора этого чата`,
        disable_mentions: true
      });
    }
  }
}

export default new KickCommand();

import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import authService from '~/services/auth.service';

class SetStreakCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'setstreak',
        description: 'Изменить огонек'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 7,
        typeAccess: 'auth',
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
    const memberId = ctx.hasReplyMessage ? ctx.replyMessage?.senderId : await getMemberId(args[0] || '');
    if (!memberId || memberId === -1 || !args || (args.length < 1 && !ctx.hasReplyMessage)) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ @link / reply ] [streak] (streak_max)`);
      return;
    }

    const streak = Number(args[ctx.hasReplyMessage ? 0 : 1]);
    if (args[ctx.hasReplyMessage ? 0 : 1] === undefined || !Number.isInteger(streak)) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ @link / reply ] [streak] (streak_max)`);
      return;
    }

    const streakMax = Number(args[ctx.hasReplyMessage ? 1 : 2] ?? streak);

    if (streak <= 0 || streakMax <= 0) {
      await SendVK.danger(ctx, 'Значение не может быть меньше 1 дня!');
      return;
    }

    if (streakMax && streakMax < streak) {
      await SendVK.danger(ctx, 'Рекордный показатель не может быть меньше обычного!');
      return;
    }

    const user = await authService.getUserByVkId(memberId);
    if (!user) {
      await SendVK.danger(ctx, 'Пользователь не найден');
      return;
    }

    await authService.updateStreak(user.id, streak, streakMax);
    await ctx.send(`🔥 Установлено новое значение дней подряд\n\nТекущее: ${streak}\nМаксимальное: ${streakMax}`);
  }
}

export default new SetStreakCommand();

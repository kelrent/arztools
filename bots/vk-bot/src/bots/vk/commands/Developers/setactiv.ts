import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import userService from '~/services/vkuser.service';

class SetActivCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'setactiv',
        description: 'Выдать баллы актива в президиуме'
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
    if (!memberId || memberId === -1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ @link / reply ] [+-count]`);
      return;
    }

    const action = args[ctx.hasReplyMessage ? 0 : 1];
    if (!action || !/^([+-]?\d+)$/.test(action)) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ @link / reply ] [+-count]`);
      return;
    }

    const countChange = parseInt(action, 10);

    let active = await userService.getUserActivity(memberId);

    if (!active) {
      active = await userService.createUser(memberId, {
        last: Date.now(),
        count: countChange
      });
    } else {
      active.score = /^[-+]/.test(action) ? active.score + countChange : countChange;

      await userService.updateUserActivityCount(memberId, active.score);
    }

    await SendVK.success(ctx, `Для [id${memberId}|пользователя] установлено ${countChange > 0 ? `+${countChange}` : countChange} баллов (итого: ${active.score})`);
  }
}

export default new SetActivCommand();

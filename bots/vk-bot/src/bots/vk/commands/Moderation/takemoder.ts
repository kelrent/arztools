import { MessageContext } from 'vk-io';
import pingUser from '~/helpers/pingUser';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import userService from '~/services/vkuser.service';
import moderatorsService from '~/services/moderation.service';
import getMemberId from '~/helpers/getUserIdByScreenName';

class TakeModerCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'takemoder', description: 'Снять права модератора' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
        typeAccess: 'auth',
        aliases: [],
        devOnly: true,
        category: 'Moderators',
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
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ @link / reply ]`);
      return;
    }

    const pingMember = await pingUser(memberId);
    const isModerator = await userService.isModerator(memberId);

    if (!isModerator) {
      await SendVK.warn(ctx, `${pingMember} не является модератором!`);
      return;
    }

    await moderatorsService.fireModerator(memberId);
    await SendVK.success(ctx, `${pingMember} снят с поста модератора!`);
  }
}

export default new TakeModerCommand();

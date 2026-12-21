import { getRandomId } from 'vk-io';
import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import moderatorsService from '~/services/moderation.service';
import userService from '~/services/vkuser.service';
import noop from '~/helpers/noop';
import getMemberId from '~/helpers/getUserIdByScreenName';
import pingUser from '~/helpers/pingUser';

class GiveModerCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'givemoder', description: 'Выдача прав модератора' },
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

    const pingModerator = await pingUser(memberId);

    if (await userService.isModerator(memberId)) {
      await SendVK.danger(ctx, `${pingModerator} уже является модератором!`, { disable_mentions: true });
      return;
    }

    await moderatorsService.makeModerator(memberId);
    await SendVK.success(ctx, `${pingModerator} назначен модератором!`, { disable_mentions: true });

    await vk.client.api.messages
      .send({
        user_id: memberId,
        random_id: getRandomId(),
        message: '😎 Вы были назначены модератором чатов Arizona Tools!\nДоступные команды: /help moder'
      })
      .catch(noop);
  }
}

export default new GiveModerCommand();

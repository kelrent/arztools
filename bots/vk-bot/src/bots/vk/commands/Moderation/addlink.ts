import { MessageContext } from 'vk-io';
import { ModeratorAction } from '@generated/prisma';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import findLinkInStr from '~/helpers/findLinkInStr';
import linksService from '~/services/links.service';
import moderationService from '~/services/moderation.service';
import vk from '~/bots/vk';

class AddLinkCommands extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'addlink',
        description: 'Добавить ссылку в список разрешённых'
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
    const [link] = await findLinkInStr(args[0]);

    if (!link || !link.length || link.length > 1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [link]`);
      return;
    }

    const isDeveloper = vk.isDeveloper(ctx.senderId);
    const hasLimit = await moderationService.hasLimitOf(ctx.senderId, 'ADDLINK');

    if (!isDeveloper && hasLimit) {
      await SendVK.danger(ctx, 'Вы достигли лимита использования этой команды за сутки');
      return;
    }

    await linksService.createLink(link);
    await moderationService.logModerationAction(ModeratorAction.ADDLINK, ctx.senderId, ctx.peerId - 2_000_000_000, undefined, link);

    await SendVK.success(ctx, `Ссылка "${link}" добавлена в список разрешенных!`);
  }
}

export default new AddLinkCommands();

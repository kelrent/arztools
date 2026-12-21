import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import plural from '~/helpers/plural';
import toolsBadge from '~/helpers/toolsBadge';
import chunk from '~/helpers/chunk';
import toolsService from '~/services/tools.service';
import authService from '~/services/auth.service';

class BadgeWipeCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'badge_wipe', description: 'Вайп значка' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: true,
        category: 'Developers',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const badge = args[0];
    if (!badge) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [badge_id]`);
      return;
    }

    const badgeInfo = await toolsService.findBadge(badge);

    if (!badgeInfo) {
      await SendVK.danger(ctx, 'Такого значка не существует! (/badge)');
      return;
    }

    const users = await authService.getBadgeInUser(badgeInfo.id);
    if (users.length === 0) {
      await ctx.reply(`🤨 Значка «@arztools (${badgeInfo.name})» ещё нет ни у кого!`);
      return;
    }

    const result = [];
    for (const user of users) {
      if ((await toolsBadge('remove', user.vk_id, badgeInfo.id)) > 1) {
        result.push(user.vk_id);
      }
    }
    const chunks = chunk(
      [
        `🎖 Значок «@arztools (${badgeInfo.name})» был успешно удалён у ${result.length} ${plural(result.length, 'пользователя', 'пользователей', 'пользователей')}!`,
        '',
        'ID пользователей у которых он был:',
        result.join(', ')
      ].join('\n'),
      2000
    );
    for (const chunk of chunks) {
      await ctx.send(chunk);
    }
  }
}

export default new BadgeWipeCommand();

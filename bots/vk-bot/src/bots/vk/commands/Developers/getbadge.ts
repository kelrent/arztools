import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import plural from '~/helpers/plural';
import toolsService from '~/services/tools.service';
import authService from '~/services/auth.service';

class GetBadgeCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'getbadge', description: 'Узнать, кто имеет значок по его ID' },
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
    const [badgeId, isArray] = args;
    if (!badgeId || !isArray || isNaN(Number(isArray)) || !['1', '0'].includes(isArray)) {
      await SendVK.usage(ctx, `/${ctx.userdata.cmdName} (badge_id) [1/0 - вывод в виде массива]`);
      return;
    }

    const badgeInfo = await toolsService.findBadge(badgeId);
    if (!badgeInfo) {
      await SendVK.danger(ctx, 'Такого значка не существует! (/badge)');
      return;
    }

    const users = await authService.getBadgeInUsersOrLastProject(badgeInfo.id);

    const usersString = plural(users.length, 'пользователя', 'пользователей', 'пользователей', true);
    if (users.length > 0) {
      if (isArray === '1') {
        const result = [];
        for (const user of users) {
          result.push(user.id);
        }
        await ctx.send([`🎖 Значок «@arztools (${badgeInfo.name})» есть у ${usersString}`, JSON.stringify(result)].join('\n'));
      } else {
        const result = users.length < 100 ? users.map((user, i) => `${i + 1}) @id${user.vk_id}(${user.login || 'Неизвестный'}) [ID: ${user.id} | ${user.last_tools_ver}]`) : [];
        await ctx.send([`🎖 Значок «@arztools (${badgeInfo.name})» есть у ${usersString}`, result.join('\n')].join('\n'), {
          disable_mentions: 1
        });
      }
    } else {
      await SendVK.danger(ctx, `Значок «@arztools (${badgeInfo.name})» ещё нет ни у кого!`);
    }
  }
}

export default new GetBadgeCommand();

import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import plural from '~/helpers/plural';
import humanTiming from '~/helpers/humanTiming';
import authService from '~/services/auth.service';

class BetaInfoCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'betainfo', description: 'Информация о бета тестерах' },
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
    const [project] = args;
    if (!args || !['mobile', 'arizona'].includes(project)) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [arizona | mobile]`);
      return;
    }

    const badgeId = project === 'arizona' ? 5 : 22;
    const testers = await authService.getTesters(badgeId);

    const answer = [`🧪 В команде ${plural(testers.length, 'тестер', 'тестера', 'тестеров', true)}`];
    for (const tester of testers) {
      const time = new Date(tester.last_tools_auth).getTime() / 1000;
      const lastUpdate = humanTiming(tester.last_tools_auth) + ' назад ' + (Math.floor(Date.now() / 1000) - time > 172800 ? ' ⚠️' : ' ✅');
      answer.push(`{${tester.last_tools_ver}} » @id${tester.vk_id}(${tester.login || 'Неизвестный'}) | В сети ${lastUpdate}`);
    }

    await ctx.send(answer.join('\n'));
  }
}

export default new BetaInfoCommand();

import { MessageContext } from 'vk-io';
import { formatedAliases } from '~/forum/alias';
import { IServerParse } from '~/forum/types';
import BaseCommand from '~/structures/BaseCommand';
import techStatsService from '~/services/techStats.service';

class JBTechCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'jbt', description: 'Вывод статистики по тех. разделам на форуме' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: ['техвывод'],
        devOnly: false,
        category: 'Tech',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 15,
        disabled: false,
        access: 6,
        typeAccess: 'tech'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const serversThatNeedToBeParsed: IServerParse[] = [];
    for (const { server } of formatedAliases) {
      serversThatNeedToBeParsed.push({
        name: server.name,
        title: 'Технический раздел',
        url: server.techUrl,
        type: server.type
      });
    }

    const message = await ctx.send('📬 Сбор статистики по форумам технического раздела');
    const results = await techStatsService.parseTechStats(serversThatNeedToBeParsed, 7);
    const formatted = techStatsService.formatStatsMessage(results, '📬 Статистика по форумам технического раздела:', false);

    await message.editMessage(formatted);
  }
}

export default new JBTechCommand();

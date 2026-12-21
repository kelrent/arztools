import { MessageContext } from 'vk-io';
import { IKeyServerList } from '~/types';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import serversService from '~/services/servers.service';
import levelListService from '~/services/levelList.service';

interface ICriteriaData {
  days: number;
  reputation: number;
}

class CFGInfoCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'cfginfo', description: 'Информация о сервере из БД' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    if (ctx.userdata.adminUser.lvl <= 0) {
      await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      return;
    }

    const servers = await serversService.getServer(ctx.userdata.adminUser.server);
    if (!servers) {
      await SendVK.danger(ctx, `Сервер №${ctx.userdata.adminUser.server} не найден в базе данных!`);
      return;
    }

    const allData = (['leader', 'obzvon', 'judge', 'vosst', 'perevod'] as const).reduce(
      (acc, key) => {
        acc[key] = JSON.parse(`${servers[key]}`);
        return acc;
      },
      {} as Record<IKeyServerList, Record<string, ICriteriaData>>
    );

    const categoryMap: Record<IKeyServerList, string> = {
      leader: '🔒 Система повышения с поста лидера',
      obzvon: '🗣 Система повышения с обзвона',
      vosst: '🎲 Система повышения с восстановления',
      perevod: '👥 Система повышения при переводе',
      judge: '👨‍⚖️ Система повышения для судей'
    };

    const levels = await levelListService.getLevelListByFilter(1, 4);
    let result = `👤 Информация для сервера ${servers.servername} [ID: ${servers.id}]`;

    for (const [key, title] of Object.entries(categoryMap)) {
      const keys = key as IKeyServerList;
      result += `\n${title}:\n`;
      result += levels
        .map((level, index) => {
          const nextLevel = levels[index + 1];
          if (!nextLevel) {
            return '';
          }

          const plus = index + 2;
          const data = allData[keys][plus] || { days: 0, reputation: 0 };

          return `${level.lvl} (№${level.id}) -> ${nextLevel.lvl} (№${plus})\n- Количество дней: ${data.days}\n- Количество репорта: ${data.reputation}\n`;
        })
        .join('');
    }

    await ctx.send(result);
  }
}

export default new CFGInfoCommand();

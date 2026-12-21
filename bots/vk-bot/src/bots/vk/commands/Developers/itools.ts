import { MessageContext } from 'vk-io';
import { getServers } from '~/constants';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import toolsService from '~/services/tools.service';

type ServerType = 'samp' | 'crmp' | 'five';

interface ServerInfo {
  all: number;
  error: number;
  online: number;
  mobile?: number;
  online_mobile?: number;
  serverOnline: Set<number>;
  vk: number;
  login: {
    day: number;
    week: number;
    month: number;
  };
  reg: {
    day: number;
    week: number;
    month: number;
  };
  vicecity?: number;
}

interface ArrayInfo {
  [serverType: string]: ServerInfo;
}

class IToolsCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'itools',
        description: 'Статистика Arizona Tool'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 0,
        typeAccess: 'none',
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

  protected async cmd(ctx: MessageContext): Promise<void> {
    const info = await this.getInformationTools();
    if (!info) {
      await SendVK.danger(ctx, 'Ошибка при формировании массива данных.');
      return;
    }

    const VK = info['samp'].vk + info['crmp'].vk + info['five'].vk;
    const allUsers = info['samp'].all + info['five'].all + info['crmp'].all;
    await ctx.send(
      [
        '📈 Стастистика использования:',
        '',
        '📋 Учетных записей:',
        `1) Arizona RP: ${info['samp'].all} (+${info['samp'].reg.day})`,
        `2) Rodina RP: ${info['crmp'].all} (+${info['crmp'].reg.day})`,
        `3) Arizona V: ${info['five'].all} (+${info['five'].reg.day})`,
        `Итого: ${allUsers} (+${info['samp'].reg.day + info['crmp'].reg.day + info['five'].reg.day})`,
        '',
        '🟢 Пользователи онлайн:',
        `1) Arizona RP: ${info['samp'].online} (${info['samp'].serverOnline.size} серверов)`,
        `2) Rodina RP: ${info['crmp'].online} (${info['crmp'].serverOnline.size} серверов)`,
        `3) Arizona V: ${info['five'].online} (${info['five'].serverOnline.size} серверов)`,
        '',
        `Итого: ${info['samp'].online + info['crmp'].online + info['five'].online} (${info['samp'].serverOnline.size + info['crmp'].serverOnline.size + info['five'].serverOnline.size} из ${Object.keys(await getServers()).length - 5} серверов)`,
        '⚡ Активность [ День / Неделя / Месяц ]:',
        `1) Arizona RP: ${info['samp'].login.day} / ${info['samp'].login.week} / ${info['samp'].login.month}`,
        `2) Rodina RP: ${info['crmp'].login.day} / ${info['crmp'].login.week} / ${info['crmp'].login.month}`,
        `3) Arizona V: ${info['five'].login.day} / ${info['five'].login.week} / ${info['five'].login.month}`,
        '',
        '👀 Привязки ВКонтакте:',
        `1) Arizona RP: ${info['samp'].vk} чел.`,
        `2) Rodina RP: ${info['crmp'].vk} чел.`,
        `3) Arizona V: ${info['five'].vk} чел.`,
        '',
        'Прочая статистика:',
        `📱 Всего Mobile пользователей: ${info['samp'].mobile}, в сети: ${info['samp'].online_mobile} чел.`,
        `📎 Привязано VK: ${VK} (${((VK / allUsers) * 100).toFixed(2)}%)`,
        `🌴 Онлайн на Vice City: ${info['samp'].vicecity} чел.`
      ].join('\n')
    );
  }

  async getInformationTools() {
    const toDate = Math.round(+new Date() / 1000); // Сегодняшняя дата в секундах

    const onlineDate = toDate - 150;
    const timeOneDay = 24 * 60 * 60; // Один день в секундах
    const dayDate = toDate - timeOneDay;
    const weekDate = toDate - timeOneDay * 7;
    const monthDate = toDate - timeOneDay * 30;

    const arrayInfo: ArrayInfo = {
      samp: {
        all: 0,
        error: 0,
        online: 0,
        serverOnline: new Set(),
        vk: 0,
        mobile: 0,
        online_mobile: 0,
        login: { day: 0, week: 0, month: 0 },
        reg: { day: 0, week: 0, month: 0 },
        vicecity: 0
      },
      crmp: {
        all: 0,
        error: 0,
        online: 0,
        serverOnline: new Set(),
        vk: 0,
        login: { day: 0, week: 0, month: 0 },
        reg: { day: 0, week: 0, month: 0 }
      },
      five: {
        all: 0,
        error: 0,
        online: 0,
        serverOnline: new Set(),
        vk: 0,
        login: { day: 0, week: 0, month: 0 },
        reg: { day: 0, week: 0, month: 0 }
      }
    };

    const users = await toolsService.getUsers();
    for (const user of users) {
      const server = Number(user.server);
      const serverType: ServerType = +server < 500 || +server === 1000 ? 'samp' : server > 500 && server < 600 ? 'crmp' : 'five';
      const addToInfo = arrayInfo[serverType];
      const updated = (new Date(user.updated).getTime() / 1000) | 0;
      const created = (new Date(user.created).getTime() / 1000) | 0;

      addToInfo.all++;
      if (user.auth_id != null) {
        addToInfo.vk++;
      }

      if (updated > onlineDate) {
        addToInfo.serverOnline.add(server);
      }

      if (updated > onlineDate) {
        if (user.on_mobile && addToInfo.online_mobile) {
          addToInfo.online_mobile++;
        }

        addToInfo.online++;
      }

      if (updated > dayDate) {
        addToInfo.login.day++;
      }

      if (updated > weekDate) {
        addToInfo.login.week++;
      }

      if (updated > monthDate) {
        addToInfo.login.month++;
      }

      if (created > dayDate) {
        addToInfo.reg.day++;
      }

      if (created > weekDate) {
        addToInfo.reg.week++;
      }

      if (created > monthDate) {
        addToInfo.reg.month++;
      }

      if (user.on_mobile && addToInfo.mobile) {
        addToInfo.mobile++;
      }

      if (user.on_vice && serverType == 'samp' && addToInfo.vicecity !== undefined) {
        addToInfo.vicecity++;
      }
    }

    return arrayInfo;
  }
}

export default new IToolsCommand();

import BaseCron from '~/structures/BaseCron';
import axios from 'axios';
import vk from '~/bots/vk';
import { VK_WIDGET_TOKEN } from '~/envs';
import toolsService from '~/services/tools.service';
import logger from '~/logger';

interface IResultITools {
  result: {
    [serverType: string]: {
      all: number;
      error: number;
      online: number;
    };
  };
  count: number;
}

class UpdateWidget extends BaseCron {
  constructor() {
    super({
      data: {
        name: 'updateWidget',
        time: '*/5 * * * *',
        description: 'Обновление виджета',
        startOnAppStart: false
      },
      settings: undefined,
      beforeExecute: []
    });
  }

  static async arrayITools() {
    const toDate = Math.round(+new Date() / 1000);
    const onlineDate = toDate - 150;
    const arrayInfo: IResultITools = {
      result: {
        samp: {
          all: 0,
          error: 0,
          online: 0
        },
        crmp: {
          all: 0,
          error: 0,
          online: 0
        },
        five: {
          all: 0,
          error: 0,
          online: 0
        },
        undefined: {
          all: 0,
          error: 0,
          online: 0
        }
      },
      count: 0
    };

    const users = await toolsService.getUsers();
    users.forEach((user) => {
      const serverId = Number(user.server);
      const serverType: 'samp' | 'crmp' | 'five' | 'undefined' =
        serverId < 500 || serverId === 1000 ? 'samp' : serverId > 500 && serverId < 600 ? 'crmp' : serverId > 2000 && serverId < 2100 ? 'five' : 'undefined';
      const updated = (new Date(user.updated).getTime() / 1000) | 0;
      if (updated > onlineDate) {
        arrayInfo['result'][serverType].online++;
        arrayInfo['count']++;
      }
    });

    return arrayInfo;
  }

  override async cmd() {
    if (process.env.NODE_ENV === 'development') {
      return;
    }

    const infoTools = await UpdateWidget.arrayITools();
    const versionInfo: { [key in string]: { version: string; link: string } } = {
      samp: {
        version: '0.0.0',
        link: 'https://pc.az-ins.com/resource/scripts/tools/arizona/version.json'
      },
      crmp: {
        version: '0.0.0',
        link: 'https://pc.az-ins.com/resource/scripts/tools/rodina/version.json'
      },
      five: {
        version: '0.0.0',
        link: 'https://pc.az-ins.com/resource/scripts/tools/five/update.json'
      }
    };

    for (const game in versionInfo) {
      const info = versionInfo[game];
      try {
        const query = await axios.get(info.link);
        info.version = query.data.version;
      } catch { }
    }

    const body = {
      title: 'Пользователи в сети',
      title_counter: infoTools.count,
      head: [
        { text: 'Проект' },
        { text: 'Онлайн', align: 'center' },
        {
          text: 'Актуальная версия',
          align: 'right'
        }
      ],
      body: [
        [
          {
            icon_id: 'club62212254',
            text: 'Arizona RP',
            url: 'vk.ru/arizonastaterp'
          },
          { text: infoTools['result']['samp'].online },
          { text: versionInfo['samp'].version }
        ],
        [
          {
            icon_id: 'club106099125',
            text: 'Rodina RP',
            url: 'vk.ru/rodina_rp'
          },
          { text: infoTools['result']['crmp'].online },
          { text: versionInfo['crmp'].version }
        ],
        [
          {
            icon_id: 'club198870746',
            text: 'Arizona V',
            url: 'vk.ru/arizona_v'
          },
          { text: infoTools['result']['five'].online },
          { text: versionInfo['five'].version.replace('v', '') }
        ]
      ]
    };

    try {
      vk.client.api.appWidgets.update({
        type: 'table',
        v: '5.199',
        access_token: VK_WIDGET_TOKEN,
        code: `return ${JSON.stringify(body)};`
      });
      logger.log('Онлайн проектов обновлён');
    } catch (error) {
      logger.warn(error);
    }
  }
}

export default new UpdateWidget();

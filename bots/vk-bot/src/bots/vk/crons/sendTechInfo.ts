import { getRandomId } from 'vk-io';
import { IServerParse } from '~/forum/types';
import { formatedAliases } from '~/forum/alias';
import BaseCron from '~/structures/BaseCron';
import vk from '~/bots/vk';
import techStatsService from '~/services/techStats.service';
import { VK_CHAT_TECH_ASSIST } from '~/envs';
import techadminsService from '~/services/techadmins.service';
import plural from '~/helpers/plural';

class SendTechInfo extends BaseCron {
  constructor() {
    super({
      data: {
        name: 'sendTechInfo',
        time: '0 * * * *',
        description: 'Отправка статистики по тех. разделу',
        startOnAppStart: false
      },
      settings: undefined,
      beforeExecute: []
    });
  }

  static async sendTechStatsNotifications(needParse: IServerParse[], days: number) {
    if (Array.isArray(needParse) && !needParse.length) {
      return;
    }

    const results = await techStatsService.parseTechStats(needParse, days);

    const resultTech = results.filter((el) => el.hasManyHourTechCf);
    if (resultTech.length) {
      const formatted = techStatsService.formatStatsMessage(resultTech, '📬 Более 16 часов без ответов в тех. разделе:');
      await vk.client.api.messages.send({
        peer_id: VK_CHAT_TECH_ASSIST,
        random_id: getRandomId(),
        ...formatted
      });

      let i = 0;
      for (const result of results) {
        if (result.status === 'error') {
          await vk.client.api.messages.send({
            peer_id: VK_CHAT_TECH_ASSIST,
            random_id: getRandomId(),
            message: `❌ Ошибка при парсинге ${result.serverName} | ${result.reason}`
          });

          i++;
          if (i >= 5 && i !== results.length) {
            await vk.client.api.messages.send({
              peer_id: VK_CHAT_TECH_ASSIST,
              random_id: getRandomId(),
              message: `... и ещё ` + plural(results.length - i, 'ошибка', 'ошибки', 'ошибок', true)
            });
            break;
          }
        }
      }
    }

    const filterResults = results.filter((result) => result.hasManyHour);
    if (filterResults.length) {
      const formatted = techStatsService.formatStatsMessage(filterResults, '⚠️ Более 20 часов без ответов в тех. разделе:');
      const staffMembers = await techadminsService.getTechAdminsByAccess(8);
      for (const member of staffMembers) {
        await vk.client.api.messages.send({
          peer_id: member.vkId,
          random_id: getRandomId(),
          ...formatted
        });
      }
    }
  }

  override async cmd() {
    if (process.env.NODE_ENV === 'development') {
      return;
    }

    const serversThatNeedToBeParsed: IServerParse[] = [];
    for (const { server } of formatedAliases) {
      serversThatNeedToBeParsed.push({
        name: server.name,
        title: 'Технический раздел',
        url: server.techUrl,
        type: server.type
      });
    }

    await SendTechInfo.sendTechStatsNotifications(serversThatNeedToBeParsed, 7);
  }
}

export default new SendTechInfo();

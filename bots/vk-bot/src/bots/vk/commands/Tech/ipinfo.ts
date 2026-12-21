import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import fetchIpLocation from '~/helpers/fetchIpLocation';
import getDistanceFromLatLonInKm from '~/helpers/getDistanceFromLatLonInKm';

class IPInfoCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'ipinfo', description: 'Получить информацию об IP' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: false,
        category: 'Tech',
        typeAccess: 'tech',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 1
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (args.length < 1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ip_1] [ip_2 (необязательно)]`);
      return;
    }

    const ipRegex = /^(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)){3}$/;
    const invalidIPs = args.filter((ip) => !ipRegex.test(ip));
    if (invalidIPs.length > 0) {
      await SendVK.danger(ctx, `Неверно введены IP-адреса: ${invalidIPs.join(', ')}`);
      return;
    }

    const text = [];
    let lat1, lon1, lat2, lon2;
    const ip1Info = await fetchIpLocation(args[0]);
    if (ip1Info) {
      lat1 = ip1Info.lat;
      lon1 = ip1Info.lon;
      text.push(
        `1️⃣ Информация по IP ${args[0]}`,
        `- Страна: ${ip1Info.country}`,
        `- Город: ${ip1Info.regionName}, ${ip1Info.city}`,
        `- Провайдер: ${ip1Info.as}`,
        `📱: ${ip1Info.mobile ? 'Да' : 'Нет'} | Proxy: ${ip1Info.proxy ? 'Да' : 'Нет'}`,
        ''
      );
    } else {
      text.push(`1️⃣ Информация по IP ${args[0]}`, '- Не удалось получить информацию!', '');
    }

    if (args[1]) {
      const ip2Info = await fetchIpLocation(args[1]);
      if (ip2Info) {
        lat2 = ip2Info.lat;
        lon2 = ip2Info.lon;
        text.push(
          `2️⃣ Информация по IP ${args[1]}`,
          `- Страна: ${ip2Info.country}`,
          `- Город: ${ip2Info.regionName}, ${ip2Info.city}`,
          `- Провайдер: ${ip2Info.as}`,
          `📱: ${ip2Info.mobile ? 'Да' : 'Нет'} | Proxy: ${ip2Info.proxy ? 'Да' : 'Нет'}`,
          ''
        );

        if (lat1 && lon1) {
          const distance = getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2);
          text.push(`\n🚩 Расстояние между городами: ${distance} км`);
        }
      } else {
        text.push(`2️⃣ Информация по IP ${args[1]}`, '- Не удалось получить информацию!');
      }
    }

    await ctx.send(text.join('\n'));
  }
}

export default new IPInfoCommand();

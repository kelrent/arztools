import { MessageContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import fetchIpLocation from '~/helpers/fetchIpLocation';

class GetIPButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'getip', description: 'Проверить IP адрес' },
      beforeExecute: [],
      settings: {
        type: 'text',
        devOnly: false,
        category: 'Admins',
        cooldown: 5,
        disabled: false,
        access: 1,
        typeAccess: 'admins'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const ip = ctx.messagePayload['ip'];
    const text = [];
    const ip1Info = await fetchIpLocation(ip);
    if (ip1Info) {
      text.push(
        `1️⃣ Информация по IP ${ip}`,
        `- Страна: ${ip1Info.country}`,
        `- Город: ${ip1Info.regionName}, ${ip1Info.city}`,
        `- Провайдер: ${ip1Info.as}`,
        `📱: ${ip1Info.mobile ? 'Да' : 'Нет'} | Proxy: ${ip1Info.proxy ? 'Да' : 'Нет'}`,
        ''
      );
    } else {
      text.push(`1️⃣ Информация по IP ${ip}`, '- Не удалось получить информацию!', '');
    }

    await ctx.send(text.join('\n'));
  }
}

export default new GetIPButton();

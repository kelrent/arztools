import { MessageContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import adminsService from '~/services/admins.service';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import { APIError, getRandomId } from 'vk-io';
import logger from '~/logger';
import { dateToHuman } from '~/helpers/dateFormatHelper';

class NewInActiveButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'newinactive', description: 'Неактивы' },
      beforeExecute: [],
      settings: {
        type: 'text',
        devOnly: false,
        category: 'Admins',
        cooldown: 5,
        disabled: false,
        access: 4,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const inactive = await adminsService.getInactiveById(ctx.messagePayload['idbd']);
    if (inactive) {
      let status = 0;
      let statusText;
      if (+ctx.messagePayload['type'] === 1) {
        status = 1;
        statusText = 'одобрен';
      } else if (+ctx.messagePayload['type'] === 2) {
        status = 2;
        statusText = 'отказан';
      } else if (+ctx.messagePayload['type'] === 3) {
        status = 2;
        statusText = 'отменён';
      }

      await adminsService.updateInactiveStatus(ctx.messagePayload['idbd'], status, ctx.senderId);
      await ctx.send(`👀 Неактив администратора [id${inactive.vkid}|${inactive.nick}] [№${ctx.messagePayload['idbd']}] был ${statusText}`);
      try {
        await vk.client.api.messages.send({
          disable_mentions: 1,
          peer_id: inactive.vkid,
          random_id: getRandomId(),
          message: `👋 Привет, ${inactive.nick}!\n\n🛸 Твой неактив, который был взят с ${dateToHuman(new Date(inactive.start * 1000))} по ${dateToHuman(new Date(inactive.end * 1000))} был ${statusText} администратором [id${ctx.senderId}|${ctx.userdata.toolsUser?.nick ?? ctx.userdata.vkName}]`
        });
      } catch (error) {
        logger.error('Ошибка кнопки "newinactive":', error);
        await SendVK.warn(ctx, `Не удалось отправить сообщение пользователю [id${inactive.vkid}|${inactive.nick}].\nОшибка: ${error instanceof APIError ? error.message : error}`);
      }
    } else {
      await SendVK.danger(ctx, `Неактив с ID ${ctx.messagePayload['idbd']} не найден`);
      return;
    }
  }
}

export default new NewInActiveButton();

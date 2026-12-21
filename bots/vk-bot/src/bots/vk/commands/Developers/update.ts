import { APIError, getRandomId } from 'vk-io';
import { LINKS_PROJECTS } from '~/constants';
import { IResponseProjectInfo } from '~/types';
import { VK_CHAT_USERS } from '~/envs';
import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import noop from '~/helpers/noop';
import vk from '~/bots/vk';
import logger from '~/logger';

class UpdateCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'update', description: 'Отправить в беседу пользователей информацию по обновлению' },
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

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const types = args[0];
    if (!types || !['arizona', 'rodina', 'five', 'mobile'].includes(types)) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [arizona/rodina/five/mobile]`);
      return;
    }

    const link = LINKS_PROJECTS[types as keyof typeof LINKS_PROJECTS];
    const response: IResponseProjectInfo = await fetch(link)
      .then((res) => res.json())
      .catch(noop);
    if (!response) {
      await SendVK.danger(ctx, 'Произошла ошибка при получении данных');
      return;
    }

    const texts = {
      arizona: `💚 Arizona RP | Новое обновление!\nВерсия: ${response.version}\n\n🌍 Список изменений:\n`,
      mobile: `💚 Arizona Mobile | Новое обновление!\nВерсия: ${response.version}\n\n🌍 Список изменений:\n`,
      rodina: `💜 Rodina RP | Новое обновление!\nВерсия: ${response.version}\n\n🌍 Список изменений:\n`,
      five: `🤍 Arizona V | Новое обновление!\nВерсия: ${response.version}\n\n🌍 Список изменений:\n`
    };

    let changes = texts[types as keyof typeof texts];

    for (const [, value] of Object.entries(response.changes)) {
      const lines = changes.split('\n');
      if (lines.length >= 20) {
        await vk.client.api.messages.send({
          peer_id: VK_CHAT_USERS,
          message: changes,
          random_id: getRandomId()
        });
        changes = `- ${value}\n`;
      } else {
        changes += `- ${value}\n`;
      }
    }

    if (new Date().getHours() >= 23 || new Date().getHours() <= 6) {
      changes += '\n\n@online';
    } else {
      changes += '\n\n@all';
    }

    try {
      await vk.client.api.messages.send({
        peer_ids: VK_CHAT_USERS,
        message: changes,
        random_id: getRandomId()
      });
      await ctx.reply(
        `🦈 Сообщение об обновлении скрипта на ${types === 'arizona' ? 'Arizona RP' : types === 'rodina' ? 'Rodina RP' : types === 'mobile' ? 'Arizona Mobile' : 'Arizona V'} до версии ${response.version}`
      );
    } catch (error) {
      logger.error(error);
      if (error instanceof APIError) {
        await SendVK.danger(ctx, `Не удалось закрепить сообщение\nПричина: ${error.message}`);
      }
    }
  }
}

export default new UpdateCommand();

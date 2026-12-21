import { APIError } from 'vk-io';
import { MessageContext } from 'vk-io';
import { USER_BOT_ID } from '~/envs';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import logger from '~/logger';
import pingUser from '~/helpers/pingUser';

class AJoinCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'ajoin',
        description: 'Вступить в беседу руководства Arizona Admins'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: false,
        category: 'Main',
        canUseInDirect: true,
        canUseInChats: false,
        cooldown: 5,
        disabled: false,
        access: 6,
        typeAccess: 'admins'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Ваш аккаунт не найден в системе Arizona Admins!');
      return;
    }

    if (ctx.userdata.adminUser.access < 6) {
      await SendVK.warn(ctx, `У вас недостаточно прав для вступления в этот чат!\nВаш уровень доступа: ${ctx.userdata.adminUser.access} (нужен 6+)`);
      return;
    }

    try {
      const result = await vk.userBot.api.friends.add({
        user_id: ctx.senderId,
        follow: 1
      });
      if (result === 1) {
        await SendVK.danger(ctx, `Добавьте ${await pingUser(USER_BOT_ID)} к себе в друзья, а затем пропишите команду ещё раз`);
      } else {
        await vk.userBot.api.messages.addChatUser({
          chat_id: 923,
          user_id: ctx.senderId,
          visible_messages_count: 250
        });
        await SendVK.success(ctx, 'Успешное добавление в беседу руководства Arizona Admins!');
      }
    } catch (error) {
      if (error instanceof APIError) {
        if (error.code === 15) {
          await SendVK.warn(ctx, 'Вы уже состоите в конференции руководства Arizona Admins, либо вышли из неё самостоятельно');
          return;
        }

        logger.error(error);
        await SendVK.warn(
          ctx,
          [
            '⚠️ Не удалось добавить Вас в конференцию руководства Arizona Admins!',
            `Ошибка VK: ${error.message}`,
            '',
            '💡 Возможные причины:',
            '1) Вы запретили добавлять себя в беседы в настройках приватности',
            '2) Вы уже были в этой беседе и вышли из неё самостоятельно',
            '',
            '🔗 Попробуйте вступить по этой ссылке:',
            'https://vk.me/join/AZQ1dxY3ggbcxS/iquwEPC3Q'
          ].join('\n')
        );
        return;
      }
    }
  }
}

export default new AJoinCommand();

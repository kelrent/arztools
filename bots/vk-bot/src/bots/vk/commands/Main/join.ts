import { APIError } from 'vk-io';
import { MessageContext } from 'vk-io';
import { getServerInfo } from '~/constants';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import logger from '~/logger';
import toolsService from '~/services/tools.service';
import vkuserService from '~/services/vkuser.service';
import noop from '~/helpers/noop';
import plural from '~/helpers/plural';
import pingUser from '~/helpers/pingUser';
import { USER_BOT_ID } from '~/envs';

const CHAT_USERBOT_PARLAMENT = 266;
const CHAT_USERBOT_GOSDUMA = 299;

class JoinCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'join', description: 'Присоединиться в беседу проекта' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 0,
        typeAccess: 'auth',
        aliases: [],
        devOnly: false,
        category: 'Main',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    if (await vkuserService.isModerator(ctx.senderId)) {
      await vk.userBot.api.messages
        .addChatUser({
          chat_id: CHAT_USERBOT_PARLAMENT,
          user_id: ctx.senderId,
          visible_messages_count: 250
        })
        .catch(noop);

      await vk.userBot.api.messages
        .addChatUser({
          chat_id: CHAT_USERBOT_GOSDUMA,
          user_id: ctx.senderId,
          visible_messages_count: 250
        })
        .catch(noop);

      await ctx.reply(`Добавление в беседы на правах модератора...\nЕсли вас никуда не добавило, примите ${await pingUser(USER_BOT_ID)} в друзья и повторите попытку..`);
      return;
    }

    if (!ctx.userdata.authUser) {
      await SendVK.danger(ctx, 'Не удалось найти Ваш аккаунт в Arizona Auth');
      return;
    }

    const gameInfo = await toolsService.getDetailInfoUser(ctx.userdata.authUser.id);

    if (!gameInfo) {
      await SendVK.danger(ctx, 'Похоже, вы не пользователь Arizona Tools 😧');
      return;
    }

    if (gameInfo.days > 3) {
      const strDays = plural(gameInfo.days, 'день', 'дня', 'дней', true);
      const serverName = await getServerInfo(gameInfo.server).then((r) => r?.name ?? 'Неизвестный');

      await SendVK.danger(
        ctx,
        `Последний вход в игру зафиксирован с аккаунта ${gameInfo.nick} (Сервер: ${serverName}) ${strDays} назад\n\nДля того, чтобы попасть в беседу администраторов, пожалуйста, зайдите в игру с Arizona Tools и попробуйте еще раз`
      );
      return;
    }

    if (Number(gameInfo.server) > 1000) {
      await SendVK.danger(ctx, 'К сожалению, конференции для Вашего проекта не существует!');
      return;
    }

    const chatId = Number(gameInfo.server) >= 500 ? CHAT_USERBOT_GOSDUMA : CHAT_USERBOT_PARLAMENT;

    try {
      await vk.userBot.api.messages.addChatUser({
        chat_id: chatId,
        user_id: ctx.senderId,
        visible_messages_count: 250
      });

      const projectName = Number(gameInfo.server) >= 500 ? 'Rodina Role Play' : 'Arizona Role Play';
      await SendVK.success(ctx, `Успешное добавление в беседу администрации проекта ${projectName}! Приятного общения!`);
      return;
    } catch (err_1) {
      if (err_1 instanceof APIError) {
        if (err_1.message.includes("Access denied: can't add this user")) {
          await SendVK.warn(ctx, `Добавьте ${await pingUser(USER_BOT_ID)} в друзья, чтобы он мог пригласить вас в беседу`);
          return;
        } else if (err_1.message.includes('Access denied: user already in')) {
          await SendVK.danger(ctx, 'Вы уже есть в этой беседе или вышли из неё самостоятельно');
          return;
        }

        try {
          const res = await vk.userBot.api.messages.getInviteLink({ peer_id: chatId + 2_000_000_000 });
          await SendVK.danger(ctx, [`Не удалось добавить вас в беседу!`, `Причина: ${err_1.message}`, ``, `Попробуйте вступить в неё вручную по ссылке: ${res.link}`].join('\n'));
          return;
        } catch (err_2) {
          logger.error(err_1, err_2);
          await SendVK.danger(ctx, `Не удалось добавить вас в беседу, сообщите разработчикам`);
          return;
        }
      }
    }
  }
}

export default new JoinCommand();

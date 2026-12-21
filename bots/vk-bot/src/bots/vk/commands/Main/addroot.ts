import { APIError } from 'vk-io';
import { USER_BOT_ID } from '~/envs';
import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import vk from '~/bots/vk';
import SendVK from '~/structures/SendVK';
import logger from '~/logger';
import pingUser from '~/helpers/pingUser';

class AddRootCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'addroot', description: `Добавить @id${USER_BOT_ID} (юзербота) в беседу` },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: false,
        category: 'Main',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    try {
      const result = await vk.client.api.messages.getInviteLink({
        peer_id: ctx.peerId,
        reset: 0
      });
      if (!result.link) {
        await SendVK.danger(ctx, `Не получилось получить ссылку на эту беседу для ${await pingUser(USER_BOT_ID)}, попробуйте добавить его вручную`);
        return;
      }

      try {
        await vk.userBot.api.messages.joinChatByInviteLink({
          link: result.link
        });
      } catch (errorJoin) {
        if (errorJoin instanceof APIError) {
          if (errorJoin.message === 'Access denied: user already in') {
            await SendVK.danger(ctx, `${await pingUser(USER_BOT_ID)} уже есть в этой беседе..`);
            return;
          } else if (errorJoin.message === "You don't have access to this chat") {
            await SendVK.danger(ctx, `Похоже, ${await pingUser(USER_BOT_ID)} уже ранее состоял в этой беседе и был исключён из неё. Вы можете добавить его обратно только вручную`);
            return;
          }

          await SendVK.danger(ctx, `Боту ${await pingUser(USER_BOT_ID)} не удалось вступить в эту беседу\nПричина: ${errorJoin.message}`);
        }
      }
    } catch (error) {
      logger.error(error);
      if (error instanceof APIError) {
        let reason = error.message;
        if (error.code === 919 || error.code === 15) {
          reason = 'У @arztools (бота) нет прав просматривать ссылку-приглашение для этой беседы';
        }

        await SendVK.danger(ctx, `Не получилось добавить ${await pingUser(USER_BOT_ID)} в эту беседу\n${reason}`);
        return;
      }
    }
  }
}

export default new AddRootCommand();

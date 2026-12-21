import { APIError } from 'vk-io';
import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import moderationService from '~/services/moderation.service';
import vk from '~/bots/vk';

class AFKKickCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'afkkick',
        description: 'Исключить всех забаненых/удалённых участников беседы'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: moderationService.ACCESS_MODER_ONLY,
        typeAccess: 'moderation',
        aliases: [],
        devOnly: false,
        category: 'Moderation',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 60,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const isDeveloper = vk.isDeveloper(ctx.senderId);
    const hasLimit = await moderationService.hasLimitOf(ctx.senderId, 'AFKKICK');

    if (!isDeveloper && hasLimit) {
      await SendVK.danger(ctx, 'Вы достигли лимита использования этой команды за сутки');
      return;
    }

    let count = 0;
    let success = 0;

    try {
      const members = await vk.client.api.messages.getConversationMembers({
        peer_id: ctx.peerId
      });

      for (const user of members.profiles) {
        if (user.deactivated) {
          const isAdmin = members.items.some((member) => member.member_id === user.id && member.is_admin);
          if (!isAdmin) {
            count++;

            try {
              await vk.client.api.messages.removeChatUser({
                chat_id: ctx.peerId - 2_000_000_000,
                member_id: user.id
              });

              success++;
            } catch { }
          }
        }
      }

      if (count === 0) {
        await ctx.reply('😪 Забаненных участников не найдено');
      } else {
        await ctx.reply(`🥰 Чистка забаненных участников окончена!\nКикнуто ${success} из ${count}`);
      }
    } catch (error) {
      if (error instanceof APIError) {
        await SendVK.danger(ctx, `Не удалось найти забаненных участников!\nПричина: ${error.message}`);
      } else {
        await SendVK.danger(ctx, `Ошибка поиска забаненных участников`);
      }
    }

    await moderationService.logModerationAction('AFKKICK', ctx.senderId, ctx.peerId - 2_000_000_000, undefined, `${success}/${count}`);
  }
}

export default new AFKKickCommand();

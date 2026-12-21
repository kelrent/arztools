import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import adminsService from '~/services/admins.service';
import logger from '~/logger';

class CheckRegAllCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'checkregall', description: 'Статистика регистрации в системе Admins' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 5,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    if (ctx.userdata.adminUser.lvl <= 0) {
      await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      return;
    }

    if (!args || args.length < 1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [peer_id]\nПолучить PEER_ID - /chatinfo (от числа отнимите 2000000000)`);
      return;
    }

    const id = +args[0] + 2000000000;
    if (isNaN(id)) {
      await SendVK.danger(ctx, 'ID должен быть числом');
      return;
    }

    const stats = {
      count: 0,
      regCount: 0,
      unAccessCount: 0,
      unRegCount: 0
    };
    let text = ['🐣 Проверка регистрации на сайте:\n\n'];
    try {
      const conference = await vk.client.api.messages.getConversationsById({
        peer_id: id,
        extended: 0
      });
      if (!conference.items.length) {
        await SendVK.danger(ctx, 'Беседа не найдена!');
        return;
      }

      const peer = await vk.client.api.messages.getConversationMembers({
        peer_id: id,
        extended: 0
      });
      for (const member of conference.items) {
        if (member.is_admin || member.is_owner) {
          continue;
        }

        stats.count++;
        const user = await adminsService.getAdminByVkId(member.member_id);
        const userInfo = peer.profiles.find((profile) => profile.id === member.member_id);
        if (!user) {
          stats.unRegCount++;
          if (text.length >= 40) {
            await ctx.send(text.join('\n'));
            text = [`⛔ ${userInfo?.first_name} ${userInfo?.last_name}\n`];
          } else {
            text.push(`⛔ ${userInfo?.first_name} ${userInfo?.last_name}\n`);
          }

          continue;
        }

        if (user.accept !== 1 && user.access <= 0) {
          stats.unAccessCount++;
          if (text.length >= 40) {
            await ctx.send(text.join('\n'));
            text = [`⛔ ${userInfo?.first_name} ${userInfo?.last_name}\n`];
          } else {
            text.push(`⛔ ${userInfo?.first_name} ${userInfo?.last_name}\n`);
          }
        } else {
          stats.regCount++;
          if (text.length >= 40) {
            await ctx.send(text.join('\n'));
            text = [`✅ ${userInfo?.first_name} ${userInfo?.last_name}\n`];
          } else {
            text.push(`✅ ${userInfo?.first_name} ${userInfo?.last_name}\n`);
          }
        }
      }
      text.push(
        `\n🐞 Всего пользователей: ${stats.count}\n✅ Зарегистрированы: ${stats.regCount}\n🔐 Не зарегистрированы: ${stats.unAccessCount}\n⛔ Не имеют доступ к регистрации: ${stats.unRegCount}`
      );
      await ctx.send(text.join('\n'));
    } catch (error: any) {
      logger.error(error);
      await SendVK.danger(ctx, `Произошла ошибка: ${error.message}`);
      return;
    }
  }
}

export default new CheckRegAllCommand();

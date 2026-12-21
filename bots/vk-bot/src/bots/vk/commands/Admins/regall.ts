import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import adminsService from '~/services/admins.service';
import logger from '~/logger';
import { dateToHuman } from '~/helpers/dateFormatHelper';

class RegAllCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'regall', description: 'Выдать доступ к регистрации всей беседе' },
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
      await SendVK.warn(ctx, 'Недостаточно прав для выдачи доступа к регистрации');
      return;
    }

    if (ctx.userdata.adminUser.access < 5) {
      await SendVK.warn(ctx, `Недостаточно прав для выдачи доступа к регистрации`);
      return;
    }

    if (!args.length) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [chat_id / 0 = текущая]\n\nПолучить ID беседы - /getcf`);
      return;
    }

    const peerId = args[0];
    if (!peerId || isNaN(+peerId) || !Number.isInteger(+peerId)) {
      await SendVK.danger(ctx, 'Не указан ID беседы или он не является числом');
      return;
    }

    try {
      const peer = await vk.client.api.messages.getConversationMembers({
        peer_id: +peerId == 0 ? ctx.peerId : 2_000_000_000 + Number(peerId),
        extended: 0
      });
      if (peer.items.length === 0) {
        await SendVK.danger(ctx, 'Беседа не найдена, проверьте правильность введенного ID');
        return;
      }

      const text = [
        `🐣 Выдача доступа регистрации к сайту:`,
        `👤 Сервер: №${ctx.userdata.adminUser.server}`,
        `👀 Регистрация доступна до ${dateToHuman(new Date(Date.now() + 24 * 60 * 60 * 1000))}`,
        '',
        ''
      ];
      const stats: { [key in 'count' | 'regcount' | 'unregcount']: number } = {
        count: 0,
        regcount: 0,
        unregcount: 0
      };
      for (const member of peer.items) {
        if (member.member_id > 0) {
          if (member.is_admin || member.is_owner) {
            continue;
          }

          const userInfo = peer.profiles.find((p) => p.id === member.member_id);
          stats.count++;
          const user = await adminsService.getAdminByVkId(member.member_id);
          if (user) {
            if (user.registration === 0) {
              await adminsService.updateAdmin(user.id, {
                registration: 1,
                regtime: Math.floor(new Date(Date.now() + 24 * 60 * 60 * 1000).getTime() / 1000),
                server: ctx.userdata.adminUser.server
              });
              stats.regcount++;
              if (text.length >= 40) {
                await ctx.send(text.join('\n'));
                text.length = 0;
                text.push(`✅ ${userInfo?.first_name} ${userInfo?.last_name}`);
              } else {
                text.push(`✅ ${userInfo?.first_name} ${userInfo?.last_name}`);
              }
            } else {
              stats.unregcount++;
              if (text.length >= 40) {
                await ctx.send(text.join('\n'));
                text.length = 0;
                text.push(`⚠️ ${userInfo?.first_name} ${userInfo?.last_name}`);
              } else {
                text.push(`⚠️ ${userInfo?.first_name} ${userInfo?.last_name}`);
              }
            }
          } else {
            await adminsService.createUser({
              vkid: member.member_id,
              regtime: Math.floor(new Date(Date.now() + 24 * 60 * 60 * 1000).getTime() / 1000),
              registration: 1,
              server: ctx.userdata.adminUser.server,
              note: ''
            });

            stats.regcount++;
            if (text.length >= 40) {
              await ctx.send(text.join('\n'));
              text.length = 0;
              text.push(`✅ ${userInfo?.first_name} ${userInfo?.last_name}`);
            } else {
              text.push(`✅ ${userInfo?.first_name} ${userInfo?.last_name}`);
            }
          }
        }
      }

      text.push(`\n🔐 Всего пользователей: ${stats.count}\n✅ Доступ выдан: ${stats.regcount}\n⚠️ Уже имеют доступ: ${stats.unregcount}`);
      text.push(`\n🔗 Ссылка для регистрации: https://admin.arztools.tech/reg.php`);

      await ctx.send(text.join('\n'));
    } catch (error: any) {
      logger.error(error);
      await SendVK.danger(ctx, 'Беседа не найдена. Проверьте правильность введенного ID');
    }
  }
}

export default new RegAllCommand();

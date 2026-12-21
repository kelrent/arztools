import { APIError, KeyboardBuilder } from 'vk-io';
import { getServerInfo } from '~/constants';
import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import conferenceService from '~/services/conference.service';
import getMemberId from '~/helpers/getUserIdByScreenName';
import adminsService from '~/services/admins.service';
import pingUser from '~/helpers/pingUser';
import vk from '~/bots/vk';

class UserCFCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'usercf',
        description: 'Список бесед, в которых состоит пользователь'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 6,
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

    const memberId = ctx.hasReplyMessage ? ctx.replyMessage?.senderId : await getMemberId(args[0] || '');
    if (!memberId || memberId === -1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ @link / reply ]`);
      return;
    }

    const admin = await adminsService.getAdminByVkId(memberId);
    if (!admin) {
      ctx.send(`👤 ${await pingUser(memberId)} не является пользователем Arizona Admins`);
      return;
    }

    const message = await ctx.send('🔎 Идет поиск, пожалуйста, подождите...');

    const lines = [];
    const serverName = await getServerInfo(admin.server).then((r) => r?.shortName ?? 'Неизвестный');

    lines.push(`👤 Пользователь: ${await pingUser(memberId, admin.nick)} [LVL: ${admin.lvl}]`);
    lines.push(`🏙️ Сервер: ${serverName} №${admin.server}`);
    lines.push(`⚜️ Доступ: ${admin.access}`);
    lines.push('');
    lines.push('✉️ Список бесед:');

    let index = 0;
    let maxAccess = 0;

    const conferences = await conferenceService.getConferenceByServerId(true, admin.server);
    for (const conference of conferences) {
      index++;

      const result = await vk.client.api.messages.getConversationMembers({
        peer_id: 2_000_000_000 + conference.peer
      }).catch((err: APIError) => {
        lines.push(`⛔ ${index}) ${conference.name} [ID: ${conference.peer} | D: ${conference.access}] - ${err.message}`);
        return null;
      });

      if (!result) {
        continue;
      }

      if (result.items.some((member) => member.member_id === memberId)) {
        let accessWarning = "";
        if (conference.access > admin.access) {
          accessWarning = ` (⚠️ Доступ выше чем у пользователя)`;
        }

        if (conference.access > maxAccess) {
          maxAccess = conference.access;
        }

        lines.push(`💚 ${conference.name} [ID: ${conference.peer} | D: ${conference.access}] - В беседе${accessWarning}`);
      } else {
        lines.push(`🩶 ${conference.name} [ID: ${conference.peer} | D: ${conference.access}] - Не в беседе`);
      }
    }

    if (index === 0) {
      lines.push(`- Ни одной беседы не привязано к серверу №${admin.server}!`);
    }

    let keyboard: KeyboardBuilder | undefined = undefined;
    if (maxAccess > admin.access) {
      keyboard = new KeyboardBuilder().inline()
        .textButton({
          label: `/setdostup @id${memberId} ${maxAccess} Повышен`,
          color: 'positive'
        });
    }

    message.editMessage({
      message: lines.join('\n'),
      keyboard
    });
  }
}

export default new UserCFCommand();

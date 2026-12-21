import { MessageContext } from 'vk-io';
import { AdminsLevel } from '~/types';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import adminsService from '~/services/admins.service';

class AdmListCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'admlist',
        description: 'Список администрации сервера'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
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

  protected async cmd(ctx: MessageContext): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    if (ctx.userdata.adminUser.lvl <= 0) {
      await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      return;
    }

    const users = await adminsService.getAdminsByServer(ctx.userdata.adminUser.server);

    const batchSize = 20;
    const messageParts = [];

    for (let i = 0; i < users.length; i += batchSize) {
      const batch = users.slice(i, i + batchSize).map((user, index) => `${i + index + 1}) [id${user.vkid}|${user.nick}] [${user.prefix}] - ${user.post || AdminsLevel[user.lvl]} (${user.lvl} LVL)`);

      messageParts.push(i === 0 ? `📊 Список администрации (${users.length} чел.):\n\n` + batch.join('\n') : batch.join('\n'));
    }

    for (const msg of messageParts) {
      await ctx.send({ message: msg, disable_mentions: true });
    }
  }
}

export default new AdmListCommand();

import { APIError, getRandomId } from 'vk-io';
import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import vk from '~/bots/vk';
import SendVK from '~/structures/SendVK';
import chunk from '~/helpers/chunk';
import adminsService from '~/services/admins.service';

class ASayCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'asay', description: 'Расссылка по уровню (Admins)' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: true,
        category: 'Developers',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!args || args.length < 2) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [level] [message]\n\nСообщение будет отправлено в ЛС паблика всем активным администраторам Arizona Admins с данным уровнем`);
      return;
    }

    const level = args[0];
    const message = args.slice(1).join(' ').trim();
    const users = await adminsService.getAdminsByLevel(+level);
    if (users.length <= 0) {
      await SendVK.warn(ctx, `Администраторов с уровнем ${level} не найдено!`);
      return;
    }

    const results = {
      success: 0,
      message: ['Результат отправки рассылки:\n\n']
    };

    for (const user of users) {
      try {
        await vk.client.api.messages.send({
          peer_id: user.vkid,
          message,
          random_id: getRandomId()
        });

        results.success++;
        results.message.push(`✅ @id${user.vkid}(${user.nick})`);
      } catch (error) {
        if (error instanceof APIError) {
          results.message.push(`❌ @id${user.vkid}(${user.nick})`);
        } else {
          results.message.push(`❌ @id${user.vkid}(${user.nick})`);
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    results.message.push(`\n\n✅ Успешно: ${results.success}`);
    results.message.push(`\n⛔ Не отправлено: ${users.length - results.success}`);

    const chunks = chunk(results.message.join('\n'), 1000);
    for (const chunk of chunks) {
      await ctx.send(chunk);
    }
  }
}

export default new ASayCommand();

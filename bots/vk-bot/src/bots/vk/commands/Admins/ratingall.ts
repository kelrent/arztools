import { MessageContext } from 'vk-io';
import { AdminsLevel } from '~/types';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import plural from '~/helpers/plural';
import logger from '~/logger';
import adminsService from '~/services/admins.service';

class RatingAllCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'ratingall',
        description: 'Рейтинг всей администрации'
      },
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

    if (!args || args.length < 2) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [LVL] [+1 | -1 | 1] [Причина]`);
      return;
    }

    const lvl = +args[0];
    const value = args[1];
    const reason = args.slice(2).join(' ').trim() || 'Не указано';
    const valueNumber = parseInt(value.replace('-', '').replace('+', ''), 10);
    const action = value.startsWith('-') ? 'remove' : value.startsWith('+') ? 'add' : 'set';

    const adminsList = await adminsService.getAdminsByServerAndLvl(ctx.userdata.adminUser.server, [lvl]);

    if (!adminsList.length) {
      await SendVK.danger(ctx, `Пользователей не было найдено с уровнем доступа ${lvl} на сервере ${ctx.userdata.adminUser.server}`);
      return;
    }

    if (ctx.userdata.adminUser.access < 8 && ctx.userdata.adminUser.access <= lvl) {
      await SendVK.danger(ctx, 'Ваш доступ недостаточен!');
      return;
    }

    const stats: { success: number; errors: number; listSuccess: string[]; listErrors: string[] } = {
      success: 0,
      errors: 0,
      listSuccess: [],
      listErrors: []
    };
    for (const admin of adminsList) {
      try {
        const messages = {
          msg: `💚 ${ctx.userdata.adminUser.post || AdminsLevel[ctx.userdata.adminUser.lvl]} ${ctx.userdata.adminUser.nick} установил администратору ${admin.nick}`,
          msglog: `${ctx.userdata.adminUser.post || AdminsLevel[ctx.userdata.adminUser.lvl]} <a href="user.php?id=${ctx.userdata.adminUser.id}">${ctx.userdata.adminUser.nick}</a> установил администратору ${admin.nick} очки рейтинга "${value}" по причине "${reason}" (был: ${admin.scores})`
        };

        if (action === 'add') {
          messages['msg'] += ` +${plural(valueNumber, 'очко рейтинга', 'очка рейтинга', 'очков рейтинга', true)} по причине ${reason} (Было: ${admin.scores}) (Стало: ${admin.scores + valueNumber})`;
        } else if (action === 'set') {
          messages['msg'] += ` ${plural(valueNumber, 'очко рейтинга', 'очка рейтинга', 'очков рейтинга', true)} по причине ${reason} (Было: ${admin.scores}) (Стало: ${valueNumber})`;
        } else if (action === 'remove') {
          messages['msg'] += ` -${plural(valueNumber, 'очко рейтинга', 'очка рейтинга', 'очков рейтинга', true)} по причине ${reason} (Было: ${admin.scores}) (Стало: ${admin.scores - valueNumber})`;
        }

        await adminsService.updateCount(admin.id, action, 'scores', valueNumber);
        await adminsService.createLog({
          vkuser: admin.vkid,
          server: ctx.userdata.adminUser.server,
          log: messages['msglog']
        });
        stats.success++;
        stats.listSuccess.push(`- ${admin.nick}`);
      } catch (error) {
        logger.error(error);
        stats.errors++;
        stats.listErrors.push(`- ${admin.nick}`);
      }
    }

    await ctx.send(
      `💯 Выдача рейтинга 💯\n✅ Успешно:\n${stats.listSuccess.join('\n')}\n🤚 Не удалось выдать:\n${stats.listErrors.length === 0 ? '- Все успешно выдано.\n' : stats.listErrors.join('\n')}\n🔔 Причина выдачи: {$reason}`
    );
  }
}

export default new RatingAllCommand();

import { MessageContext } from 'vk-io';
import { AdminsLevel } from '~/types';
import getFullNameById from '~/helpers/getFullNameById';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import plural from '~/helpers/plural';
import adminsService from '~/services/admins.service';

class SetDayCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'setday',
        description: 'Установить количество дней до повышения'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 4,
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
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [@ping/NickName] [+1 | -1 | 1] [Причина]`);
      return;
    }

    const user = ctx.hasReplyMessage
      ? ctx.replyMessage?.senderId
      : await (async () => {
        const memberId = await getMemberId(args[0] || '');
        return memberId !== -1 ? memberId : args[0];
      })();
    const value = args[ctx.hasReplyMessage ? 0 : 1];
    const reason =
      args
        .slice(ctx.hasReplyMessage ? 1 : 2)
        .join(' ')
        .trim() || 'Не указано';
    const valueNumber = parseInt(value.replace('-', '').replace('+', ''), 10);
    const action = value.startsWith('-') ? 'remove' : value.startsWith('+') ? 'add' : 'set';

    const admin = await adminsService.getFindAdmin(user, Number(ctx.userdata.adminUser?.server));
    if (!admin) {
      await SendVK.danger(ctx, `Пользователь ${!isNaN(Number(user)) ? `${(await getFullNameById(Number(user))).name}` : user} не зарегистрирован в Arizona Admins`);
      return;
    }

    if (admin.accept !== 1 && admin.access <= 0) {
      await SendVK.danger(ctx, `Пользователь ${admin.nick} не активен!`);
      return;
    }

    if (ctx.userdata.adminUser.access < 8 && ctx.userdata.adminUser.access <= admin.access) {
      await SendVK.danger(ctx, 'Ваш доступ недостаточен!');
      return;
    }

    const messages = {
      msg: `💚 ${ctx.userdata.adminUser.post || AdminsLevel[ctx.userdata.adminUser.lvl]} ${ctx.userdata.adminUser.nick} установил администратору ${admin.nick}`,
      msglog: `${ctx.userdata.adminUser.post || AdminsLevel[ctx.userdata.adminUser.lvl]} <a href="user.php?id=${ctx.userdata.adminUser.id}">${ctx.userdata.adminUser.nick}</a> установил администратору ${admin.nick} дни "${value}" по причине "${reason}" (был: ${admin.days})`
    };

    if (action === 'add') {
      messages['msg'] += ` +${plural(valueNumber, 'день', 'дня', 'дней', true)} по причине ${reason} (Было: ${admin.days}) (Стало: ${admin.days + valueNumber})`;
    } else if (action === 'set') {
      messages['msg'] += ` ${plural(valueNumber, 'день', 'дня', 'дней', true)} по причине ${reason} (Было: ${admin.days}) (Стало: ${valueNumber})`;
    } else if (action === 'remove') {
      messages['msg'] += ` -${plural(valueNumber, 'день', 'дня', 'дней', true)} по причине ${reason} (Было: ${admin.days}) (Стало: ${admin.days - valueNumber})`;
    }

    await adminsService.updateCount(admin.id, action, 'days', valueNumber);
    await ctx.send(messages['msg']);
    await adminsService.createLog({
      vkuser: admin.vkid,
      server: ctx.userdata.adminUser.server,
      log: messages['msglog']
    });
  }
}

export default new SetDayCommand();

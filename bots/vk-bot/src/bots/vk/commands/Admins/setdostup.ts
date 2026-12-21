import { MessageContext } from 'vk-io';
import { AdminsLevel } from '~/types';
import getFullNameById from '~/helpers/getFullNameById';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import adminsService from '~/services/admins.service';

class SetDostupCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'setdostup',
        description: 'Установить доступ пользователю'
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

    const maxAccess = ctx.userdata.adminUser.access >= 8 ? 8 : 7;

    if (!args || args.length < 2) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [@ping/NickName] [1-${maxAccess}] [Причина]`);
      return;
    }

    const user = ctx.hasReplyMessage
      ? ctx.replyMessage?.senderId
      : await (async () => {
        const memberId = await getMemberId(args[0] || '');
        return memberId !== -1 ? memberId : args[0];
      })();

    const value = +args[ctx.hasReplyMessage ? 0 : 1];
    const reason =
      args
        .slice(ctx.hasReplyMessage ? 1 : 2)
        .join(' ')
        .trim() || 'Не указано';

    if (!isNaN(value) && (value < 1 || value > maxAccess)) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [@ping/NickName] [1-${maxAccess}] [Причина]`);
      return;
    }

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

    if (admin.access === value) {
      await SendVK.danger(ctx, `Администратор ${admin.nick} уже имеет доступ "${value}"`);
      return;
    }

    if (value >= 6) {
      if (ctx.userdata.adminUser.access < 8) {
        await SendVK.danger(ctx, 'Устанавливать такой доступ могут только разработчики Arizona Tools!');
        return;
      }
    }

    const messages = {
      msg: `💚 ${ctx.userdata.adminUser.post || AdminsLevel[ctx.userdata.adminUser.lvl]} ${ctx.userdata.adminUser.nick} установил администратору ${admin.nick}`,
      msglog: `${ctx.userdata.adminUser.post || AdminsLevel[ctx.userdata.adminUser.lvl]} <a href="user.php?id=${ctx.userdata.adminUser.id}">${ctx.userdata.adminUser.nick}</a> установил администратору ${admin.nick} доступ "${value}" по причине "${reason}" (был: ${admin.days})`
    };

    await adminsService.updateAccess(admin.id, value);
    messages['msg'] += ` уровень доступа №${value} (было: ${admin.access})\n✉ Причина: ${reason}`;

    await ctx.send(messages['msg']);
    await adminsService.createLog({
      vkuser: admin.vkid,
      server: ctx.userdata.adminUser.server,
      log: messages['msglog']
    });
  }
}

export default new SetDostupCommand();

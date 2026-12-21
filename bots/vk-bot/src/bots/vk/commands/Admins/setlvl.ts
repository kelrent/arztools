import { MessageContext } from 'vk-io';
import { AdminsLevel } from '~/types';
import getFullNameById from '~/helpers/getFullNameById';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import serversService from '~/services/servers.service';
import levelListService from '~/services/levelList.service';
import adminsService from '~/services/admins.service';

class SetLvlCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'setlvl',
        description: 'Установить уровень пользователю (при понижении/корректировки)'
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
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [@ping/NickName] [0-7] [Причина]`);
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
    if (value < 0 || value > 7) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [@ping/NickName] [0-7] [Причина]`);
      return;
    }

    const admin = await adminsService.getFindAdmin(user, Number(ctx.userdata.adminUser?.server));
    if (!admin) {
      await SendVK.danger(ctx, `Пользователь ${!isNaN(Number(user)) ? `${(await getFullNameById(Number(user))).name}` : user} не зарегистрирован в Arizona Admins`);
      return;
    }

    if (ctx.userdata.adminUser.access < 8 && ctx.userdata.adminUser.access <= admin.access) {
      await SendVK.danger(ctx, 'Ваш доступ недостаточен!');
      return;
    }

    if (value === admin.lvl) {
      await SendVK.danger(ctx, `Администратор ${admin.nick} уже имеет ${admin.lvl}LVL админки`);
      return;
    }

    if (value >= ctx.userdata.adminUser.lvl) {
      await SendVK.danger(ctx, 'Нельзя выдать уровень больше или равный Вашему!');
      return;
    }

    const lvlValueMap: { [key: string]: 'leader' | 'obzvon' | 'vosst' | 'judge' } = {
      Лидерка: 'leader',
      Обзвон: 'obzvon',
      Восстановление: 'vosst',
      Судья: 'judge'
    };
    const lvlvalue = lvlValueMap[admin.destination] || 'leader';

    const messages = {
      msg: `💚 ${ctx.userdata.adminUser.post || AdminsLevel[ctx.userdata.adminUser.lvl]} ${ctx.userdata.adminUser.nick} установил администратору ${admin.nick} ${value}LVL (было: ${admin.lvl})\n✉ Причина: ${reason}`,
      msglog: `${ctx.userdata.adminUser.post || AdminsLevel[ctx.userdata.adminUser.lvl]} <a href="user.php?id=${ctx.userdata.adminUser.id}">${ctx.userdata.adminUser.nick}</a> установил администратору ${admin.nick} уровень "${value}" по причине "${reason}" (был: ${admin.days})`,
      secondMsg: ''
    };

    await ctx.send(messages['msg']);
    if (value <= 0) {
      if (admin.accept === 1 && admin.access > 0) {
        await adminsService.deactiveAccount(admin.id);
        messages['secondMsg'] += '⚠ |  Учётная запись администратора деактивирована\n';
      }
    } else {
      const position = await levelListService.getLevelListByName(admin.post);
      if (position || (admin.post === 'Не указано' && !admin.post)) {
        const postInfo = await levelListService.getLevelListByLevel(value);
        await adminsService.updatePost(admin.id, `${postInfo?.lvl}`);
        messages['secondMsg'] += `⚠ | Система установила администратору должность ${postInfo?.lvl}\n`;
      }

      const amass = await serversService.getServer(admin.server);
      if (amass) {
        const upArray = amass[lvlvalue]
          ? JSON.parse(amass[lvlvalue])[value + 1]
          : {
            days: 0,
            reputation: 0
          };

        await adminsService.updateInUpLvl(admin.id, {
          days: upArray.days,
          promoted: Date.now() / 1000,
          lvl: value,
          reputation: upArray.reputation
        });

        const reputationDisplay = upArray.reputation === -1 ? 'сохранится текущая' : `${upArray.reputation}`;
        messages.secondMsg += `⚠ | Изменены условия повышения с ${value}LVL на ${value + 1}LVL [Дней: ${upArray.days} | Репутации: ${reputationDisplay}]\n`;
        if (admin.accept === 0 && admin.access <= 0) {
          await adminsService.updateAccept(admin.id);
          messages.secondMsg += '⚠ |  Учётная запись администратора активирована';
        }
      }
    }

    if (!messages.secondMsg || messages.secondMsg !== '') {
      await ctx.send(messages['secondMsg']);
    }

    await adminsService.createLog({
      vkuser: admin.vkid,
      server: ctx.userdata.adminUser.server,
      log: messages['msglog']
    });
  }
}

export default new SetLvlCommand();

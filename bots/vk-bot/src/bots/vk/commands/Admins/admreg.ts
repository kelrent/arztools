import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import adminsService from '~/services/admins.service';
import getFullNameById from '~/helpers/getFullNameById';
import { dateToHuman } from '~/helpers/dateFormatHelper';

class AdmRegCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'admreg', description: 'Выдать доступ к регистрации' },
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
      await SendVK.warn(ctx, 'Недостаточно прав для выдачи доступа к регистрации');
      return;
    }

    if (ctx.userdata.adminUser.access < 4) {
      await SendVK.warn(ctx, `Недостаточно прав для выдачи доступа к регистрации`);
      return;
    }

    if (!args.length || (!ctx.hasReplyMessage && args.length < 1)) {
      await SendVK.usage(
        ctx,
        `${ctx.userdata.cmdOnly} [@ping/reply] (сервер (по умолчанию ваш сервер)) (доступ (по умолчанию 1))
				
🔢 Сервер: 1-31,101-103,501-507

🌍 Тип формы (Выдача доступа к заполнению формы с этим доступом):
1️⃣ - Администратор
2️⃣ - Следящий
3️⃣ - Заместитель ГС / Главный Следящий
4️⃣ - Следящий за Хелперами / Тех. Администратор
5️⃣ - Куратор
6️⃣ - Заместитель ГА
7️⃣ - Гл. Администратор

👀 Возможность зарегистрироваться будет действительная 24 часа с момента выдачи права на регистрацию.`
      );
      return;
    }

    const user = ctx.hasReplyMessage
      ? ctx.replyMessage?.senderId
      : await (async () => {
        const memberId = await getMemberId(args[0] || '');
        return memberId !== -1 ? memberId : args[0];
      })();

    if (!user || user === -1) {
      await SendVK.danger(ctx, 'Не удалось найти пользователя');
      return;
    }

    const server = args[ctx.hasReplyMessage ? 0 : 1] ?? ctx.userdata.adminUser.server;
    const access = args[ctx.hasReplyMessage ? 1 : 2] ?? 1;

    if (process.env.ZENO_LOCAL && (+server !== 1 || +access < 1 || +access > 7)) {
      await SendVK.warn(ctx, 'Arizona Swag — сервер 1, доступ 1–7');
      return;
    }
    if (!server || isNaN(+server) || !Number.isInteger(+server)) {
      await SendVK.danger(ctx, 'Не указан ID сервера или он не является числом');
      return;
    }

    if (!access || isNaN(+access) || !Number.isInteger(+access)) {
      await SendVK.danger(ctx, 'Не указан доступ или он не является числом');
      return;
    }

    if (+server !== ctx.userdata.adminUser.server && ctx.userdata.adminUser.access < 8) {
      await SendVK.danger(ctx, 'Вы не можете выдавать доступ на указанный сервер');
      return;
    }

    const admin = await adminsService.getAdminByVkId(+user);
    const userInfo = await getFullNameById(+user);
    if (!admin) {
      await adminsService.createUser({
        vkid: +user,
        regtime: Math.floor(new Date(Date.now() + 24 * 60 * 60 * 1000).getTime() / 1000),
        registration: 1,
        server: +server,
        access: +access,
        warns: 0,
        reprimands: 0,
        jb: 0,
        days: 0,
        plusrep: 0,
        gamerep: 0,
        dateassign: 0,
        promoted: 0,
        note: ''
      });

      await ctx.send(`👤 Доступ к регистрации успешно выдан ${userInfo.name}
Сервер: №${server}
Уровень доступа: №${access}

🖥️ Ссылка: http://admin.zeno.localhost:8081/
👀 Регистрация доступна до ${dateToHuman(new Date(Date.now() + 24 * 60 * 60 * 1000))} [24 часа]`);
    } else {
      if (admin.accept === 1) {
        await ctx.send(`👤 ${userInfo.name} уже зарегистрирован на сайте!`);
        return;
      }

      if (admin.registration === 1 && admin.regtime > Date.now() / 1000) {
        await adminsService.updateUser(admin.id, {
          registration: 0,
          regtime: 0,
          access: 0,
          accept: 0
        });

        await ctx.send(`👤 Доступ к регистрации ${userInfo.name} - отменён!`);
        return;
      }

      await adminsService.updateUser(admin.id, {
        registration: 1,
        regtime: Math.floor(new Date(Date.now() + 24 * 60 * 60 * 1000).getTime() / 1000),
        server: +server,
        access: +access,
        warns: 0,
        reprimands: 0,
        jb: 0,
        days: 0,
        plusrep: 0,
        gamerep: 0,
        dateassign: 0,
        promoted: 0,
        note: ''
      });

      await ctx.send(`👤 Доступ к регистрации успешно выдан ${userInfo.name}
Сервер: №${server}
Уровень доступа: №${access}
        
🖥️ Ссылка: http://admin.zeno.localhost:8081/
👀 Регистрация доступна до ${dateToHuman(new Date(Date.now() + 24 * 60 * 60 * 1000))} [24 часа]`);
    }
  }
}

export default new AdmRegCommand();

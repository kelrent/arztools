import { MessageContext } from 'vk-io';
import { USER_BOT_ID } from '~/envs';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import adminsService from '~/services/admins.service';
import getFullNameById from '~/helpers/getFullNameById';
import pingUser from '~/helpers/pingUser';

class PAdmCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'padm', description: 'Выдача возможности доступа к форме' },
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
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [@упоминание / reply]`);
      return;
    }

    const user = ctx.hasReplyMessage
      ? ctx.replyMessage?.senderId
      : await (async () => {
        const memberId = await getMemberId(args[0] || '');
        return memberId !== -1 ? memberId : -1;
      })();

    if (!user || user === -1) {
      await SendVK.warn(ctx, 'Пользователь не найден');
      return;
    }

    const isForm = await adminsService.isForm(+user);
    if (isForm) {
      await adminsService.updateForm(isForm.id, { status: 3 });
      await ctx.send(`👀 Возможность заполнения формы пользователю ${(await getFullNameById(+user)).name} отменена!`);
      return;
    } else {
      const vkname = await getFullNameById(+user);

      const form = await adminsService.createForm({
        server: ctx.userdata.adminUser.server,
        vkid: +user,
        vkname: vkname.name,
        time: Date.now() / 1000,
        admin: ctx.senderId
      });

      if (form[0]) {
        const text = `🌐 Право на заполнение заявки на пост администратора успешно выдано для сервера №${ctx.userdata.adminUser.server}
Пользователь: [id${+user}|${vkname.name}]
Срок заполнения: 24 часа

⬇️ Текст, который нужно отправить игроку ⬇️

Привет, будущий администратор! 👋

Для заполнения заявки добавьте ${await pingUser(USER_BOT_ID)} в друзья!
Так же, напишите текст группе arztools в лс или откройте доступ к сообщениям группе.
Заявку заполнять здесь: https://admin.arztools.tech/aform.php

❗❗ ВНИМАНИЕ ❗❗
До заполнения формы у вас обязательно должен быть привязан ВК к профилю в игре
/settings -> Привязка ВКонтакте
⚠️ Без данной привязки вы будете отказаны в админке.

👀 При возникновении ошибки при отправке формы - перезагрузите страницу, либо, попробуйте через некоторое время 

⌛ На заполнение заявки даётся ровно 24 часа!`;

        await ctx.send(text);
      } else {
        await SendVK.warn(ctx, 'Ошибка при выдаче доступа к форме');
      }
    }
  }
}

export default new PAdmCommand();

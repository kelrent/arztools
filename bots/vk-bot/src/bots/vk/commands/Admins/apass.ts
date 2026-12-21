import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import serversService from '~/services/servers.service';

class APassCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'apass',
        description: 'Админ-пароли 1-4 уровня'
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

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    const server = await serversService.getServer(ctx.userdata.adminUser.server);
    if (!server) {
      await SendVK.danger(ctx, `Сервер №${ctx.userdata.adminUser.server} не найден в базе данных!`);
      return;
    }

    const text: string[] = [];
    const password: { [key in string]: string } = JSON.parse(`${server.lvlpass}`);

    if (ctx.userdata.adminUser.access >= 6 && args.length === 2) {
      const [lvl, pass] = args;
      if (!['1', '2', '3', '4'].includes(lvl) || !pass || isNaN(Number(pass))) {
        await SendVK.warn(ctx, '❌ Неверный формат команды! Пример: /apass [LVL] [PASS]');
        return;
      }

      const oldPass = password[lvl];
      password[lvl] = pass;
      await serversService.updateLevelPass(server.id, password);
      await SendVK.success(ctx, `Пароль от ${lvl} уровня ADMIN успешно изменен [${oldPass} » ${pass}]`);
    } else {
      if (ctx.userdata.adminUser.access > 4) {
        text.push(`🔐 Админ-пароли сервера ${server.servername}[${server.id}]🔐 \n\n`);
        text.push(`1 LVL - ${password['1'] ? password['1'] : 'Не указан'}`);
        text.push(`2 LVL - ${password['2'] ? password['2'] : 'Не указан'}`);
        text.push(`3 LVL - ${password['3'] ? password['3'] : 'Не указан'}`);
        text.push(`4 LVL - ${password['4'] ? password['4'] : 'Не указан'}`);
        if (ctx.userdata.adminUser.access >= 6) {
          text.push('\n\n❔ Изменить пароль: /apass [LVL] [PASS]');
        }
      } else {
        text.push(
          `🔐 [id${ctx.senderId}|${ctx.userdata.adminUser.nick}], ${password[ctx.userdata.adminUser.lvl] ? `пароль от ${ctx.userdata.adminUser.lvl} уровня - ${password[ctx.userdata.adminUser.lvl]}` : `в Базе Данных не найдено пароля для ${ctx.userdata.adminUser.lvl} уровня`}`
        );
      }

      await ctx.reply(text.join('\n'));
    }
  }
}

export default new APassCommand();

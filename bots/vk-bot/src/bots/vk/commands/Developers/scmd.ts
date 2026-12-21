import { MessageContext } from 'vk-io';
import { IServerDefault, SERVER_SETTINGS } from '~/constants';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import authService from '~/services/auth.service';

class SCMDCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'scmd',
        description: 'Редактировать уровень доступа к команде (Admins)'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 0,
        typeAccess: 'none',
        aliases: [],
        devOnly: true,
        category: 'Developers',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!args || args.length < 4) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [server] [command_name] [access] [enabled 0/1]`);
      return;
    }

    if (isNaN(+args[0])) {
      await SendVK.warn(ctx, 'Сервер должен быть указан числом!');
      return;
    }

    if (isNaN(+args[2])) {
      await SendVK.warn(ctx, 'Указанный доступ должен быть числом!');
      return;
    }

    if (args[3] !== '0' && args[3] !== '1') {
      await SendVK.warn(ctx, 'Доступность команды обозначается 0 или 1');
      return;
    }

    const server = await authService.getServerById(+args[0]);
    if (!server) {
      await SendVK.danger(ctx, 'Указанный сервер не найден');
      return;
    }

    const settings: IServerDefault = JSON.parse(`${server.admin_settings}`) ?? SERVER_SETTINGS;

    if (!settings.hasOwnProperty('vk')) {
      settings.vk = {
        commands: {}
      };
    }

    settings.vk.commands[args[1]] = {
      enable: !!+args[3],
      access: +args[2]
    };

    await authService.updateSettings(+args[0], JSON.stringify(settings));

    await SendVK.success(
      ctx,
      `Обновление команды /${args[1]} для сервера ${server.project} ${server.name} завершено!

🛠️ Настройки команды:
1) Уровень доступа: ${+args[2]}
2) Статус команды: ${+args[3] == 1 ? '✅ Включена' : '❌ Отключена'}`
    );
  }
}

export default new SCMDCommand();

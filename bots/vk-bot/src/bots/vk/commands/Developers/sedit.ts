import { MessageContext } from 'vk-io';
import { IServerDefault, SERVER_SETTINGS } from '~/constants';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import authService from '~/services/auth.service';

class SEditCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'sedit', description: 'Изменение сервера' },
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
    if (!args || args.length < 2 || isNaN(+args[0])) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly}  [server] [0 - Connected / 1 - Accept / 2 - IP-Address] (Nick_Name - Для Accept / IP:PORT для IP)`);
      return;
    }

    const server = await authService.getServerById(+args[0]);
    if (!server) {
      await SendVK.danger(ctx, 'Указанный сервер не найден');
      return;
    }

    const settings: IServerDefault = JSON.parse(`${server.admin_settings}`) ?? SERVER_SETTINGS;
    switch (+args[1]) {
      case 0: {
        settings.connected = !settings.connected;
        await authService.updateSettings(+args[0], JSON.stringify(settings));
        await SendVK.success(ctx, `Статус сервера ${server.project} ${server.name} успешно изменен на: ${settings.connected ? '✅ Подключен' : '❌ Отключен'}`);
        return;
      }
      case 1: {
        if (!args[2]) {
          await SendVK.warn(ctx, `Необходимо передать никнейм, который будет привязан к аццептам сервера ${server.project} ${server.name}`);
          return;
        }

        const lastNickname = settings.accept_nick;
        const value = args[2] === 'null' ? null : args[2];
        if (lastNickname === value) {
          await SendVK.warn(ctx, `Никнейм ${lastNickname} уже привязан к выдаче аццептов сервера ${server.project} ${server.name}`);
          return;
        }

        settings.accept_nick = value;
        await authService.updateSettings(+args[0], JSON.stringify(settings));
        await SendVK.success(
          ctx,
          `Никнейм выдачи аццептов для сервера ${server.project} ${server.name} успешно изменен на: ${value ?? 'Не установлено'} (Было: ${lastNickname ?? 'Не установлено'})`
        );
        return;
      }
      case 2: {
        if (!args[2]) {
          await SendVK.warn(ctx, `Необходимо передать IP-Адрес, который будет привязан для сервера ${server.project} ${server.name}`);
          return;
        }

        const value = args[2] === 'null' ? null : args[2];
        const lastIP = server.address;
        if (lastIP === value) {
          await SendVK.warn(ctx, `IP-Адреса совпадают! (${lastIP} == ${args[2]})`);
          return;
        }

        await authService.updateAddress(server.number, `${value}`);
        await SendVK.success(ctx, `IP-Адрес для сервера ${server.project} ${server.name} успешно изменен на: ${args[2] ?? 'Не установлено'} (Было: ${lastIP ?? 'Не установлено'})`);
        return;
      }
      default: {
        await SendVK.danger(ctx, 'Указан неверный параметр');
        return;
      }
    }
  }
}

export default new SEditCommand();

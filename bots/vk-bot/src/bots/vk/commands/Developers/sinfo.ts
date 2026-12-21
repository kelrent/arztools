import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import authService from '~/services/auth.service';
import { IServerDefault, SERVER_SETTINGS } from '~/constants';

class SInfoCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'sinfo',
        description: 'Информация о сервере (Admins)'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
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
    if (!ctx.userdata.adminUser || ctx.userdata.adminUser.access < 7) {
      await SendVK.warn(ctx, 'Использовать команду может только команда Arizona Tools!');
      return;
    }

    if (!args || args.length < 1) {
      const servers = await authService.getServers();
      if (!servers.length) {
        await SendVK.danger(ctx, 'Не удалось найти ни одного сервера в Базе Данных!');
        return;
      }

      const array: string[] = [];
      let connected = 0;
      let disconnected = 0;
      let lastServer = -1;
      for (const server of servers) {
        if (server.number === 1000) {
          continue;
        }

        if (server.number - lastServer > 5) {
          array.push('');
        }

        lastServer = server.number;

        const stringText: string[] = [];
        const settings = JSON.parse(JSON.parse(JSON.stringify(server.admin_settings)));
        const text = `${settings.connected ? '✅' : '❌'} ${server.name} [${server.number}]`;
        if (settings.connected) {
          connected++;
        } else {
          disconnected++;
        }

        stringText.push(text);

        if (Object.keys(settings).length === 0) {
          stringText.push(' - array is empty');
        } else {
          const getKeys: string[] = settings['vk']['commands'];
          if (getKeys.length < 1) {
            stringText.push('- no commands found');
          } else {
            const cmds = [];
            for (const command in getKeys) {
              cmds.push(command);
            }
            stringText.push(` - list: /${cmds.join(', /')}`);
          }
        }

        array.push(stringText.join(' '));
      }
      array.push('');
      array.push(`✅ Подключено серверов - ${connected} шт.`);
      array.push(`❌ Не подключено серверов - ${disconnected} шт.`);
      await ctx.send('🛠️ Техническая информация по серверам Arizona Admins\n\n' + array.join('\n'));
      return;
    } else {
      if (args.length < 1 || args.length > 1) {
        await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [server]`);
      }

      if (isNaN(+args[0])) {
        await SendVK.warn(ctx, 'Сервер должен быть указан числом!');
        return;
      }

      const server = await authService.getServerById(+args[0]);
      if (!server) {
        await SendVK.warn(ctx, 'Сервер не найден!');
        return;
      }

      const settings: IServerDefault = JSON.parse(`${server.admin_settings}`) ?? SERVER_SETTINGS;
      if (Object.keys(settings).length === 0) {
        await SendVK.warn(ctx, `Сервер ${server.name} не настроен! (пустой массив)`);
        return;
      }

      const stringText: string[] = [];
      stringText.push(`🛠️ Технические настройки сервера ${server.name}`);
      stringText.push('');
      stringText.push(`Название в БД: ${server.project} ${server.name}`);
      stringText.push(`Номер сервера: ${server.number} [DBID: ${server.id}]`);
      stringText.push(`IP-Адрес в БД: ${server.address || 'Не указан'}`);
      stringText.push('');
      stringText.push('👮 Настройки Arizona Admins 👮');
      stringText.push('');
      stringText.push(`Никнейм для аццептов: ${settings.accept_nick ?? 'Не установлено'}`);
      stringText.push(`Статус подключения: ${settings.connected ? '✔️ Подключен' : '❌ Не подключен'}`);
      const getKeys = settings['vk']['commands'];

      if (Object.keys(getKeys).length < 1) {
        stringText.push('- Не найдено добавленных команд.');
      } else {
        const cmds = [];
        for (const command in getKeys) {
          cmds.push(`${command} [D: ${getKeys[command].access} | S: ${getKeys[command].enable ? 'ON' : 'OFF'}]`);
        }
        stringText.push(`- /${cmds.join('\n- /')}`);
      }

      stringText.push('');
      stringText.push('- Уровни доступа:');
      for (const number in settings.access) {
        const name = settings.access[number];
        stringText.push(`${number} - ${name}`);
      }

      await ctx.send(stringText.join('\n'));
    }
  }
}

export default new SInfoCommand();

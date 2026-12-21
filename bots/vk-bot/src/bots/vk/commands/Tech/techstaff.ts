import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import techadminsService from '~/services/techadmins.service';
import { getServerInfo } from '~/constants';
import pingUser from '~/helpers/pingUser';
import chunkToLine from '~/helpers/chunkToLine';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import plural from '~/helpers/plural';

class TechStaffCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'techstaff', description: 'Информация о составе тех. раздела' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
        typeAccess: 'tech',
        aliases: ['texinfo'],
        devOnly: false,
        category: 'Tech',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const server = Number(args[0] ?? ctx.userdata.techUser?.server);
    if (server !== 0 && isServerNumberInvalid(server, true, true, false)) {
      await SendVK.usage(ctx, `${ctx.userdata.sign}${ctx.userdata.cmdName} [сервер (0 = ВСЕ)]`);
      return;
    }

    const serverInfo = server > 0 ? await getServerInfo(server) : null;
    if (server > 0 && !serverInfo) {
      await SendVK.danger(ctx, `Сервера с ID ${server} не существует!`);
      return;
    }

    const staff = await techadminsService.getTechAdmins(server);
    if (!staff || staff.length < 1) {
      await SendVK.warn(ctx, server > 0
        ? `Список технической администрации сервера '${serverInfo!.shortName}' пуст`
        : `Список технической администрации всех серверов пуст`
      );
      return;
    }

    const messages = [
      server > 0
        ? `📌 Состав технического раздела сервера ${serverInfo!.shortName}:`
        : `📌 Состав технического раздела всех серверов:`,
      ''
    ];

    for (const tech of staff) {
      const serverPart = server > 0 ? '' : `${tech.server.toString().padStart(2, '0')} | `;
      messages.push(`🧑‍💻 ${serverPart}${await pingUser(tech.vkId, tech.nickname ?? 'NoName')} | ${tech.post} [${tech.access}]`);
    }

    messages.push('');
    messages.push(`⚙️ Всего: ` + plural(staff.length, 'администратор', 'администратора', 'администраторов', true));

    for (const chunk of chunkToLine(messages.join('\n'), 20)) {
      await ctx.send({
        message: chunk,
        disable_mentions: true
      });
    }
  }
}

export default new TechStaffCommand();

import { MessageContext } from 'vk-io';
import { gdrive } from '~/structures/GoogleAPI';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import techadminsService from '~/services/techadmins.service';
import { getServerInfo } from '~/constants';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import chunkToLine from '~/helpers/chunkToLine';

class TechSheetsCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'techsheets', description: 'Вывод участников таблиц' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 5,
        typeAccess: 'tech',
        aliases: ['listemail'],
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
    const server = Number(args[0]);
    if (server !== 0 && isServerNumberInvalid(server, true, true, false)) {
      await SendVK.usage(ctx, `${ctx.userdata.sign}${ctx.userdata.cmdName} [сервер (0 = ВСЕ)]`);
      return;
    }

    const serverName = await getServerInfo(server).then((r) => r?.name ?? 'Неизвестный');

    let techSheetsList = await techadminsService.findSheets();
    if (server !== 0) {
      techSheetsList = techSheetsList.filter((sheet) => sheet.server === server);
    }

    if (!techSheetsList || techSheetsList.length === 0) {
      await SendVK.danger(ctx, server === 0 ? `Ни одной серверной таблицы не найдено` : `Таблиц для сервера '${serverName}' не найдено`);
      return;
    }

    const sheets = await gdrive.listSheetsWithAccessBySheetsIDs(techSheetsList.map((el) => el.sheetId));
    const admins = await techadminsService.getAdminsEmails();

    let buffer: string[] = [];

    let inBase = 0;
    let notInBase = 0;

    buffer.push(server === 0 ? `📌 Участники таблиц всех серверов:` : `📌 Участники таблиц сервера ${serverName}:`);
    buffer.push('');

    for (const sheet of sheets) {
      const sheetConfig = techSheetsList.find((sheets) => sheets.sheetId === sheet.id);
      buffer.push(`📄 ${sheet.name} (${sheet.id}):`);

      sheet.permissions?.forEach((perm) => {
        if (!perm.emailAddress || perm.emailAddress === techadminsService.BOT_EMAIL) {
          return;
        }

        const serverPart = server === 0 ? '' : `[${sheetConfig?.server}] `;
        const admin = admins.find((a) => a.email === perm.emailAddress);

        if (admin) {
          inBase++;
          buffer.push(`✅ ${serverPart}Почта: ${perm.emailAddress} | Сервер: ${admin.server} | Ник: ${admin.nickname ?? '—'}`);
        } else {
          notInBase++;
          buffer.push(`❌ ${serverPart}Почта: ${perm.emailAddress} | Нет в базе`);
        }
      });

      buffer.push('');
    }

    buffer.push('');
    buffer.push(`📊 Всего: ${inBase + notInBase} | В базе: ${inBase} | Не базе: ${notInBase}`);

    for (const chunk of chunkToLine(buffer.join('\n'), 20)) {
      await ctx.send({ message: chunk });
    }
  }
}

export default new TechSheetsCommand();

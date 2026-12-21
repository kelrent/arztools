import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import techadminsService from '~/services/techadmins.service';
import { gdrive } from '~/structures/GoogleAPI';
import isEmailValid from '~/helpers/isEmailValid';
import logger from '~/logger';
import pingUser from '~/helpers/pingUser';

class TechEmailCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'techemail', description: 'Изменить пользователю Email и внести на таблицу тех. раздела сервера' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 5,
        typeAccess: 'tech',
        aliases: ['emailtex'],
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
    if (!args || args.length < 2) {
      await SendVK.usage(ctx, `${ctx.userdata.sign}${ctx.userdata.cmdName} [link/@ping] [email (или 0)]`);
      return;
    }

    const user = await getMemberId(args[0] || '');
    if (user === -1) {
      await SendVK.danger(ctx, 'Пользователь не найден, либо ссылка неверная');
      return;
    }

    const newEmail = args[1] === '0' ? null : args[1];
    if (newEmail && !isEmailValid(newEmail)) {
      await SendVK.danger(ctx, 'Укажите корректный почтовый адрес или 0 чтобы сбросить его!');
      return;
    }

    const userTech = await techadminsService.getTechAdminByVkID(user);
    if (!userTech || userTech.access <= 0) {
      await SendVK.danger(ctx, 'Указанный пользователь не является тех. администратором');
      return;
    }

    if (newEmail) {
      const existedUser = await techadminsService.getAdminByEmail(newEmail);
      if (existedUser) {
        if (existedUser.vkId !== user) {
          await SendVK.danger(ctx, 'Данный Email уже привязан к другому тех. администратору');
        } else {
          await SendVK.danger(ctx, 'Новый Email должен отличаться от старого');
        }

        return;
      }
    }

    const message = await ctx.send(`⚙️ Выполнение..`);

    const oldEmail = userTech.email;
    const log: string[] = [];

    try {
      await techadminsService.updateEmail(userTech.id, newEmail);
      const ping = await pingUser(user, (userTech.nickname ?? 'Без ника') + ` (S: ${userTech.server})`);
      if (newEmail) {
        log.push(`✅ Email пользователя ${ping} успешно изменен на ${newEmail}`);
      } else {
        log.push(`✅ Email пользователя ${ping} успешно отвязан`);
      }
    } catch (err) {
      logger.error(err);
      await SendVK.danger(ctx, 'Не удалось изменить Email пользователю, сообщите разработчику');
      return;
    }

    const [sheets, sheetsServers] = await Promise.all([gdrive.listSheetsWithAccess(), techadminsService.findSheets()]);

    const addedSheets = [];

    if (newEmail) {
      log.push('', `⚙️ Действия с новой почтой ${newEmail}:`);

      const newUserSheets = sheetsServers.filter((s) => s.server === userTech.server);
      let count = 0;

      for (const sheet of newUserSheets) {
        const sheetName = sheets.find((s) => s.id === sheet.sheetId)?.name;

        try {
          await gdrive.grantAccess(sheet.sheetId, newEmail);
          addedSheets.push(sheet.sheetId);
          log.push(`✅ ${sheetName} - Добавлен в таблицу`);
        } catch (err: any) {
          logger.error(`Ошибка при добавлении в таблицу ${sheetName}:`, err);
          log.push(`❌ ${sheetName} (ID: ${sheet.sheetId}) - Не удалось добавить в таблицу: ${err.message ?? 'Неизвестная ошибка'}`);
        }

        count++;
      }

      if (count === 0) {
        log.push(`- Отсутствуют`);
      }
    }

    if (oldEmail) {
      log.push('', `⚙️ Действия со старой почтой ${oldEmail}:`);
      let count = 0;

      const oldUserSheets = sheets.filter((sheet) => sheet.permissions?.some((perm) => perm.emailAddress === oldEmail));
      for (const sheet of oldUserSheets) {
        try {
          const perm = sheet.permissions?.find((p) => p.emailAddress === oldEmail);
          if (sheet.id && perm && perm.role !== 'owner') {
            if (addedSheets.includes(sheet.id)) {
              continue;
            }

            await gdrive.revokeAccess(sheet.id, oldEmail);
            log.push(`✅ ${sheet.name} - Доступ снят`);
          }
        } catch (err: any) {
          logger.error(`Ошибка при удалении доступа из таблицы ${sheet.name}:`, err);
          log.push(`❌ ${sheet.name} (ID: ${sheet.id}) - Не удалось снять доступ: ${err.message ?? 'Неизвестная ошибка'}`);
        }

        count++;
      }

      if (count === 0) {
        log.push(`- Отсутствуют`);
      }
    }

    await message.editMessage({ message: log.join('\n') });
  }
}

export default new TechEmailCommand();

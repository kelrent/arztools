import { MessageContext } from 'vk-io';
import { Keyboard } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import adminsService from '~/services/admins.service';
import serversService from '~/services/servers.service';

class ArchivesCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'archives', description: 'Открытые архивы' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 5,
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

  protected async cmd(ctx: MessageContext): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.warn(ctx, 'Недостаточно прав для просмотра архивов');
      return;
    }

    if (ctx.userdata.adminUser.access < 5) {
      await SendVK.warn(ctx, `Недостаточно прав для просмотра архивов`);
      return;
    }

    const serverInfo = await serversService.getServer(ctx.userdata.adminUser.server);
    if (!serverInfo) {
      await SendVK.warn(ctx, 'Не удалось получить информацию о сервере');
      return;
    }

    const archives = await adminsService.getOpenArchive(ctx.userdata.adminUser.server);
    if (!archives.length) {
      await SendVK.warn(ctx, 'Не найдено открытых архивов в БД!');
      return;
    }

    for (const archive of archives) {
      const button = Keyboard.builder()
        .textButton({
          label: `Заполнен`,
          payload: {
            command: 'archiveedit',
            type: 1,
            id: archive.id
          },
          color: 'secondary'
        })
        .textButton({
          label: `Удалить`,
          payload: {
            command: 'archiveedit',
            type: 2,
            id: archive.id
          },
          color: 'secondary'
        })
        .inline(true);
      const match = archive.archive.match(/Ник администратора который был снят: (.+)/);
      const nickname = match ? match[1] : 'Неизвестно';

      await ctx.send({
        message: `${serverInfo.servername}[${serverInfo.id}] || ${nickname} [${archive.lvl}]\n\n${archive.archive.replace(/{reason}/gi, `${archive.hide === 1 ? 'Не разглашается' : archive.reason || 'Не указана'}`)}`,
        keyboard: button
      });
    }
  }
}

export default new ArchivesCommand();

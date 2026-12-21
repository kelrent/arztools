import { MessageContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import adminsService from '~/services/admins.service';
import SendVK from '~/structures/SendVK';

class ArchiveEditButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'archiveedit', description: 'Изменение статуса' },
      beforeExecute: [],
      settings: {
        type: 'text',
        devOnly: false,
        category: 'Admins',
        cooldown: 5,
        disabled: false,
        access: 6,
        typeAccess: 'admins'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const id = ctx.messagePayload['id'];
    const type = ctx.messagePayload['type'];

    const archive = await adminsService.getArchiveById(id);

    if (!archive) {
      await SendVK.danger(ctx, `Архив с ID ${id} не найден`);
      return;
    }

    if (archive.sending !== 0) {
      await SendVK.danger(ctx, `Архив с ID ${id} уже отправлен/удален`);
      return;
    }

    const match = archive.archive.match(/Ник администратора который был снят: (.+)/);
    const nickname = match ? match[1] : 'Неизвестно';
    const action = type === 1 ? 'Занесён' : 'Удален';

    await adminsService.updateSendingArchive(id, type);
    await ctx.send(`🤖 Архиву №${id} администратора ${nickname} присвоен статус "${action}"`);
  }
}

export default new ArchiveEditButton();

import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import techadminsService from '~/services/techadmins.service';
import vk from '~/bots/vk';

class TechTagCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'techtag', description: 'Изменить должность администратора' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 3,
        typeAccess: 'tech',
        aliases: ['tagedit'],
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
      await SendVK.usage(ctx, `${ctx.userdata.sign}${ctx.userdata.cmdName} [link/@ping] [название должности]`);
      return;
    }

    const user = ctx.hasReplyMessage ? ctx.replyMessage?.senderId : await getMemberId(args[0] || '');
    const post = args.slice(1).join(' ');

    if (!user || user === -1) {
      await SendVK.danger(ctx, 'Не удалось найти пользователя');
      return;
    }

    const admin = await techadminsService.getTechAdminByVkID(user);
    if (!admin) {
      await SendVK.danger(ctx, 'Пользователь не найден в базе данных тех. администраторов');
      return;
    }

    if (!vk.isDeveloper(ctx.senderId)) {
      if (ctx.userdata.techUser && admin.access >= ctx.userdata.techUser.access) {
        await SendVK.danger(ctx, 'Вы не можете изменить должность данного администратора');
        return;
      }
    }

    await techadminsService.updateAdminByVkID(admin.vkId, { post });
    await SendVK.success(ctx, `Должность администратора успешно изменена на "${post}"`);
  }
}

export default new TechTagCommand();

import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import adminsService from '~/services/admins.service';
import { AdminHistoryBuilder } from '~/bots/vk/shared/adminHistory';

class HAdmCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'hadm',
        description: 'История изменений администратора'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 3,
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

    if (ctx.userdata.adminUser.lvl <= 0) {
      await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      return;
    }

    if (!args || (!ctx.hasReplyMessage && args.length < 1)) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [@ping/NickName]`);
      return;
    }

    const user = ctx.hasReplyMessage
      ? ctx.replyMessage?.senderId
      : await (async () => {
        const memberId = await getMemberId(args[0] || '');
        return memberId !== -1 ? memberId : args[0];
      })();

    if (!user || user === -1) {
      await SendVK.danger(ctx, 'Не удалось найти пользователя');
      return;
    }

    const admin = await adminsService.getFindAdmin(user, Number(ctx.userdata.adminUser?.server));

    if (!admin) {
      await SendVK.danger(ctx, `Пользователь не зарегистрирован в Arizona Admins`);
      return;
    }

    const builder = new AdminHistoryBuilder();
    const result = await builder.build({ id: admin.vkid });
    if (!result.success) {
      await ctx.send({ message: result.error });
      return;
    }

    await ctx.send(result.data);
  }
}

export default new HAdmCommand();

import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import logger from '~/logger';
import toolsService from '~/services/tools.service';

class UnlinkCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'unlink', description: 'Отвязать игровой аккаунт от учётной записи' },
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
    const nickname = args[0];
    const server = args[1];

    if (!nickname || !server) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [nick] [server_id]`);
      return;
    }

    const toolsUser = await toolsService.getUserByNick(nickname, Number(server));
    if (!toolsUser) {
      await SendVK.danger(ctx, 'Пользователь не найден!');
      return;
    }

    try {
      await toolsService.resetAuth(toolsUser.id);
      await SendVK.success(ctx, 'Аккаунт успешно отвязан!');
    } catch (error) {
      logger.error(error);
      await SendVK.danger(ctx, 'Не удалось отвязать аккаунт!');
    }
  }
}

export default new UnlinkCommand();

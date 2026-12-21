import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import { VKAccountsBuilder } from '~/bots/vk/shared/vkAccounts';
import getMemberId from '~/helpers/getUserIdByScreenName';
import chunkToLine from '~/helpers/chunkToLine';

class VkCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'vk', description: 'Проверить привязки по VK' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
        typeAccess: 'tech',
        aliases: [],
        devOnly: false,
        category: 'Tech',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        logsCommand: true
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!args || args.length === 0) {
      await SendVK.usage(ctx, `${ctx.userdata.sign}${ctx.userdata.cmdName} [vkId / ссылка / @ping] [0 / 1 (поиск банов, по умолчанию 1)]`);
      return;
    }

    let vkId: number;
    const input = args[0];
    const checkBans = args[1] ? args[1] === '1' : true;

    if (!isNaN(+input)) {
      vkId = +input;
    } else {
      const userId = await getMemberId(input);
      if (userId === -1) {
        await SendVK.danger(ctx, `Пользователь указан неверно либо не существует!`);
        return;
      }

      vkId = userId;
    }

    const message = await ctx.send(`🔎 Поиск привязанных аккаунтов к VK ID-${vkId}`);

    const builder = new VKAccountsBuilder();
    const result = await builder.build({ vkId, checkBans });
    if (!result.success) {
      await message.editMessage({ message: result.error });
      return;
    }

    await message.deleteMessage({ delete_for_all: true }).catch(() => { });
    for (const [i, chunk] of chunkToLine(result.data.message, 35).entries()) {
      await ctx[i === 0 ? 'reply' : 'send']({ message: chunk });
    }
  }
}

export default new VkCommand();

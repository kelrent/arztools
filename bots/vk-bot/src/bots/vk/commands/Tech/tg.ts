import { MessageContext } from 'vk-io';
import logger from '~/logger';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getTelegramIdByUsername from '~/helpers/getTelegramIdByUsername';
import { TGAccountsBuilder } from '~/bots/vk/shared/tgAccounts';
import chunkToLine from '~/helpers/chunkToLine';

class TgCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'tg', description: 'Проверить привязки по Telegram' },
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

  private extractUsernameFromLink(input: string): string | null {
    const patterns = [/^https?:\/\/t\.me\/(.+)$/i, /^t\.me\/(.+)$/i];

    for (const pattern of patterns) {
      const match = input.match(pattern);
      if (match) {
        return match[1];
      }
    }

    return null;
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!args || args.length === 0) {
      await SendVK.usage(ctx, `${ctx.userdata.sign}${ctx.userdata.cmdName} [telegramId или ссылка] [0 / 1 (поиск банов, по умолчанию 1)]`);
      return;
    }

    let tgId: number;
    const input = args[0];
    const checkBans = args[1] ? args[1] === '1' : true;

    if (!isNaN(+input)) {
      tgId = +input;
    } else {
      if (input.includes('@')) {
        await SendVK.danger(ctx, 'Поиск через символ @ не поддерживается, используйте прямую ссылку (https://t.me/username)');
        return;
      }

      const username = this.extractUsernameFromLink(input);
      if (!username) {
        await SendVK.danger(ctx, `Некорректная ссылка на пользователя`);
        return;
      }

      try {
        const userId = await getTelegramIdByUsername(username);
        if (!userId) {
          await ctx.send({ message: `❌ Пользователь "${username}" не существует или у него скрыт юзернейм` });
          return;
        }

        tgId = Number(userId);
      } catch (error) {
        logger.error('Ошибка получения TG ID по юзернейму:', error);
        await ctx.send({ message: `❌ Ошибка при получении ID пользователя "${username}"` });
        return;
      }
    }

    const message = await ctx.send(`🔎 Поиск привязанных аккаунтов к TG ID-${tgId}`);

    const builder = new TGAccountsBuilder();
    const result = await builder.build({ tgId, checkBans });
    if (!result.success) {
      await message.editMessage({ message: result.error });
      return;
    }

    await message.deleteMessage({ delete_for_all: true }).catch(() => { });
    for (const [i, chunk] of chunkToLine(result.data.message, 35).entries()) {
      await ctx[i === 0 ? 'reply' : 'send']({
        message: chunk,
        dont_parse_links: true
      });
    }
  }
}

export default new TgCommand();

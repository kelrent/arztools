import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import errorsService from '~/services/errors.service';
import chunkToLine from '~/helpers/chunkToLine';
import { dateToHuman } from '~/helpers/dateFormatHelper';

class GetErrorCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'geterror', description: 'Получить отчёт об ошибке' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: true,
        category: 'Developers',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!args || !args[0]) {
      await SendVK.danger(ctx, 'Укажите ID ошибки!');
      return;
    }

    const error = await errorsService.getErrorsById(args[0].replace('#', ''));
    if (!error) {
      await SendVK.danger(ctx, 'Ошибка не найдена!');
      return;
    }

    const text = [
      '📄 Отчёт об ошибке:',
      '',
      `🆔 ID: ${error.id}`,
      `📅 Время: ` + dateToHuman(new Date(error.createdAt)),
      `💬 Чат: ${error.chatId}`,
      `👤 Инициатор: @id${error.authorId}`,

      `🐞 Команда: /${(error?.debugInfo as { middleware?: { cmdName: string } })?.middleware?.cmdName || 'unknown'}`,
      '',
      `❌ ${(error?.errorInfo as { message: string })?.message || 'Без описания'}`
    ].join('\n');

    for (const chunk of chunkToLine(text, 25)) {
      await ctx.send(chunk, { disable_mentions: true });
    }
  }
}

export default new GetErrorCommand();

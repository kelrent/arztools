import { BaseCommand, CommandContext } from '~/bots/telegram/structures/BaseCommand';

class StartCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'start',
        description: 'Запуск бота'
      },
      settings: {
        aliases: [],
        cooldown: 0,
        disabled: false
      }
    });
  }

  public async execute(ctx: CommandContext): Promise<void> {
    const userName = ctx.user?.firstName || ctx.user?.username || 'неизвестный';
    await ctx.client.sendMessage(ctx.chatId, {
      message: `👋 Привет, ${userName}!`
    });
  }
}

export default new StartCommand();

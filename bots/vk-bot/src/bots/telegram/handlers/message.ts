import { TelegramClient } from 'telegram';
import logger from '~/logger';
import startCommand from '~/bots/telegram/commands/Main/start';

class MessageHandler {
  private commands: Map<string, any> = new Map();

  constructor() {
    this.registerCommands();
  }

  private registerCommands(): void {
    this.commands.set('start', startCommand);
  }

  public async handleMessage(event: any, client: TelegramClient): Promise<void> {
    try {
      const message = event.message;
      if (!message || !message.text) {
        return;
      }

      const text = message.text.trim();
      const args = text.split(' ').slice(1);

      if (text.startsWith('/')) {
        const commandName = text.split(' ')[0].substring(1).toLowerCase();
        const command = this.commands.get(commandName);

        if (command) {
          if (command.isDisabled()) {
            await client.sendMessage(message.chatId!, {
              message: 'Эта команда временно недоступна!',
              replyTo: message.id
            });
            return;
          }

          const user = await message.getSender();
          const username = user?.username || user?.firstName || 'неизвестный';
          logger.info(`Выполнение команды: ${commandName} от пользователя ${username}`);

          const ctx = {
            message,
            client,
            chatId: message.chatId,
            userId: user?.id,
            user
          };

          await command.execute(ctx, args);
        }
      }
    } catch (error) {
      logger.error('Ошибка обработки сообщения:', error);
    }
  }
}

export default new MessageHandler();

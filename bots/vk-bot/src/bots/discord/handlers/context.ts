import { Command } from '~/types/commands.types';
import { MessageFlags } from 'discord.js';
import logger from '~/logger';
import { generateEmbedError } from '~/helpers/embeds';
import ClientDiscord from '~/structures/ClientDiscord';
import checkCooldown from '~/helpers/checkCooldown';
import sendDiscord from '~/structures/SendDiscord';
import ClientError from '~/structures/ClientError';
import random from '~/helpers/random';

export default async (command: Command<'context'>) => {
  const client = command.client as ClientDiscord;
  if (!('isContextMenuCommand' in command)) {
    return;
  }

  if (!command.isContextMenuCommand()) {
    return;
  }

  if (!client.isLoadCommands) {
    await sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: 'Команды не загружены. Повторите попытку позже'
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return;
  }

  if (!command.userdata.contextMenu) {
    return;
  }

  const [isCooldownPassed, remainingTime] = checkCooldown(
    String(command.userdata.executor?.id),
    command.userdata.contextMenu.data.name,
    command.userdata.contextMenu?.settings.cooldown ?? 5
  );

  if (!isCooldownPassed) {
    await sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: `Подождите ещё **${remainingTime.toFixed(1)}** секунд перед повторным использованием контекста **${command.userdata.contextMenu.data.name}**`
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return;
  }

  try {
    await command.userdata.contextMenu?.execute(command);
  } catch (err: any) {
    if (err instanceof ClientError) {
      return await sendDiscord.command(command, {
        embeds: [
          generateEmbedError(client, {
            title: random<string>(['😥', '😔', '🤔', '⚠️', '⛔', '🚫']) + ' | ' + err.title,
            description: err.message
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
    } else {
      logger.error(err);
      return await sendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: `Произошла ошибка при выполнении контекста **${command.userdata.contextMenu.data.name}**`
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
    }
  }
};

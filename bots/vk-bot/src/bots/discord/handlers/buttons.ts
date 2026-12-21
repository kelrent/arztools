import { Command } from '~/types/commands.types';
import { ButtonInteraction, MessageFlags } from 'discord.js';
import { generateEmbedError } from '~/helpers/embeds';
import logger from '~/logger';
import ClientDiscord from '~/structures/ClientDiscord';
import checkCooldown from '~/helpers/checkCooldown';
import sendDiscord from '~/structures/SendDiscord';
import ClientError from '~/structures/ClientError';
import random from '~/helpers/random';

export default async (command: Command<'button'>) => {
  const client = command.client as ClientDiscord;
  if (!(command instanceof ButtonInteraction)) {
    return;
  }

  if (!client.isLoadCommands) {
    await sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: 'Команды не загружены. Повторите попытку позже'
        })
      ],
      flags: MessageFlags.Ephemeral
    });
    return;
  }

  if (!command.userdata.button) {
    return;
  }

  const [isCooldownPassed, remainingTime] = checkCooldown(
    String(command.userdata.executor?.id),
    command.userdata.button.data.name,
    command.userdata.button?.settings.cooldown ?? 5
  );

  if (!isCooldownPassed) {
    await sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: `Подождите ещё **${remainingTime.toFixed(1)}** секунд перед повторным использованием кнопки **${command.userdata.button.data.name}**`
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return;
  }

  try {
    await command.userdata.button?.execute(command);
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
      sendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: `Произошла ошибка при выполнении кнопки **${command.userdata.button.data.name}**`
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
    }
  }
};

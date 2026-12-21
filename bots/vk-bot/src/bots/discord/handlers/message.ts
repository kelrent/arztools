import { CommandInteractionOption, Message, MessageFlags } from 'discord.js';
import logger from '~/logger';
import { generateEmbedError } from '~/helpers/embeds';
import { Command } from '~/types';
import ClientDiscord from '~/structures/ClientDiscord';
import checkCooldown from '~/helpers/checkCooldown';
import getArgsInteraction from '~/helpers/getArgsInteraction';
import sendDiscord from '~/structures/SendDiscord';
import ClientError from '~/structures/ClientError';
import random from '~/helpers/random';
import getCommandId from '~/helpers/getCommandId';
import formatPingCommandDiscord from '~/helpers/formatPingCommandDiscord';

export default async (command: Command<'anyCommand'>) => {
  const client = command.client as ClientDiscord;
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

  if (!command.userdata.cmd || !command.userdata.cmdName) {
    return;
  }

  const commandId = getCommandId(client, command.guild, `${command.userdata.cmdName}`, command.userdata.cmd.settings.isGlobalCommand);

  const [isCooldownPassed, remainingTime] = checkCooldown(String(command.userdata.executor?.id), command.userdata.cmdName, command.userdata.cmd?.settings.cooldown ?? 5);

  if (!isCooldownPassed) {
    await sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: `Подождите ещё **${remainingTime.toFixed(1)}** секунд перед повторным использованием команды **${commandId !== null ? formatPingCommandDiscord(command.userdata.cmdName, commandId) : command.userdata.cmdName}**`
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    command instanceof Message
      ? await command.userdata.cmd?.executeMessage(command, command.userdata.args as string[])
      : await command.userdata.cmd?.executeInteraction(command, getArgsInteraction(command, command.userdata.args as CommandInteractionOption[]));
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
            description: `Произошла ошибка при выполнении команды **${commandId !== null ? formatPingCommandDiscord(command.userdata.cmdName, commandId) : command.userdata.cmdName}**`
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
    }
  }
};

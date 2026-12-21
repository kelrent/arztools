import { Command } from '~/types';
import { Message, MessageFlags } from 'discord.js';
import { generateEmbedError } from '~/helpers/embeds';
import ClientDiscord from '~/structures/ClientDiscord';
import sendDiscord from '~/structures/SendDiscord';
import formatPingCommandDiscord from '~/helpers/formatPingCommandDiscord';
import getCommandId from '~/helpers/getCommandId';

export default async (command: Command<'anyCommand'>) => {
  const client = command.client as ClientDiscord;
  const commandName = command instanceof Message ? command.content.slice(1).trim().split(/ +/g)[0] : command.commandName;
  if (!commandName) {
    return true;
  }

  if (command.userdata.executor?.bot) {
    return false;
  }

  let baseCmd = client.getInteraction('command', commandName);
  if (!baseCmd) {
    baseCmd = client.getInteraction('command', client.getAliases(commandName) || '');
  }

  if (!baseCmd) {
    if (command.isInteraction) {
      sendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: `Не удалось найти команду **${commandName}**!`
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
    }

    return false;
  }

  const commandId = getCommandId(client, command.guild, `${commandName}`, baseCmd.settings.isGlobalCommand);

  if (command.inGuild()) {
    let guildsId: string[];

    if (typeof baseCmd.settings.guilds === 'function') {
      const result = await (baseCmd.settings.guilds as () => Promise<string[]>).call(command);
      guildsId = Array.isArray(result) ? result : [];
    } else if ('then' in baseCmd.settings.guilds) {
      const result = await baseCmd.settings.guilds;
      guildsId = Array.isArray(result) ? result : [];
    } else {
      guildsId = baseCmd.settings.guilds;
    }

    if (!Array.isArray(guildsId) || (guildsId.length !== 0 && !guildsId.includes(command.guildId))) {
      sendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: `Команду ${commandId !== null ? formatPingCommandDiscord(commandName, commandId) : commandName} можно использовать только на определенных серверах!`
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
      return false;
    }
  }

  command.userdata.cmdName = commandName;
  command.userdata.cmd = baseCmd;

  return true;
};

import { Command } from '~/types';
import { generateEmbedError } from '~/helpers/embeds';
import { MessageFlags } from 'discord.js';
import sendDiscord from '~/structures/SendDiscord';
import formatPingCommandDiscord from '~/helpers/formatPingCommandDiscord';
import getCommandId from '~/helpers/getCommandId';

export default (command: Command<'anyCommand'>) => {
  if (command.userdata.cmd?.settings.isOnlyDM && !command.userdata.cmd?.settings.isOnlyGuilds && command.inGuild()) {
    const cmdId = getCommandId(command.client, command.guild, `${command.userdata.cmdName}`, command.userdata.cmd.settings.isGlobalCommand);
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: `Команду ${cmdId !== null ? formatPingCommandDiscord(`${command.userdata.cmdName}`, cmdId) : command.userdata.cmdName} можно использовать только в личных сообщениях!`
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return false;
  }

  return true;
};

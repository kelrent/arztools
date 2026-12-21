import { Command } from '~/types';
import { generateEmbedError } from '~/helpers/embeds';
import { MessageFlags } from 'discord.js';
import ClientDiscord from '~/structures/ClientDiscord';
import sendDiscord from '~/structures/SendDiscord';
import formatPingCommandDiscord from '~/helpers/formatPingCommandDiscord';
import getCommandId from '~/helpers/getCommandId';

export default (command: Command<'anyCommand'>) => {
  const client = command.client as ClientDiscord;
  if (command.userdata.cmd?.settings.devOnly === true && !client.isDeveloper(`${command.userdata.executor?.id}`)) {
    const cmdId = getCommandId(client, command.guild, `${command.userdata.cmdName}`, command.userdata.cmd.settings.isGlobalCommand);
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(client, {
          description: `Команда ${cmdId !== null ? formatPingCommandDiscord(`${command.userdata.cmdName}`, cmdId) : command.userdata.cmdName} недоступна Вам!`
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return false;
  }

  return true;
};

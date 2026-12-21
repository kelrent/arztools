import { generateEmbedError } from '~/helpers/embeds';
import { MessageFlags } from 'discord.js';
import { Command } from '~/types/commands.types';
import ClientDiscord from '~/structures/ClientDiscord';
import sendDiscord from '~/structures/SendDiscord';

export default (command: Command<'context'>) => {
  const client = command.client as ClientDiscord;
  if (command.userdata.contextMenu?.settings.devOnly === true && !client.isDeveloper(`${command.userdata.executor?.id}`)) {
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(client, {
          description: 'Данный контекст недоступен Вам!'
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return false;
  }

  return true;
};

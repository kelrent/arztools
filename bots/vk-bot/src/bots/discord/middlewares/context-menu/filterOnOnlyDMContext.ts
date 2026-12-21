import { Command } from '~/types/commands.types';
import { generateEmbedError } from '~/helpers/embeds';
import { MessageFlags } from 'discord.js';
import sendDiscord from '~/structures/SendDiscord';

export default (command: Command<'context'>) => {
  if (command.userdata.contextMenu?.settings.isOnlyDM && !command.userdata.contextMenu?.settings.isOnlyGuilds && command.inGuild()) {
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: 'Данный контекст можно использовать только в личных сообщениях!'
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return false;
  }

  return true;
};

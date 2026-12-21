import { Command } from '~/types/commands.types';
import sendDiscord from '~/structures/SendDiscord';
import { generateEmbedError } from '~/helpers/embeds';
import { MessageFlags } from 'discord.js';

export default (command: Command<'select'>) => {
  if (!command.userdata.button?.settings.isOnlyDM && command.userdata.button?.settings.isOnlyGuilds && !command.inGuild()) {
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: 'Данное меню можно использовать только на серверах!'
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return false;
  }

  return true;
};

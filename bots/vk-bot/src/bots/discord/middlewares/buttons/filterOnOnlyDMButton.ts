import { Command } from '~/types/commands.types';
import { generateEmbedError } from '~/helpers/embeds';
import { MessageFlags } from 'discord.js';
import sendDiscord from '~/structures/SendDiscord';

export default (command: Command<'button'>) => {
  if (command.userdata.button?.settings.isOnlyDM && !command.userdata.button?.settings.isOnlyGuilds && command.inGuild()) {
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: 'Данную кнопку можно использовать только в личных сообщениях!'
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return false;
  }

  return true;
};

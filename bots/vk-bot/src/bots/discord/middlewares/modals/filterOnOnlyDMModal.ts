import { Command } from '~/types/commands.types';
import sendDiscord from '~/structures/SendDiscord';
import { generateEmbedError } from '~/helpers/embeds';
import { MessageFlags } from 'discord.js';

export default (command: Command<'modal'>) => {
  if (command.userdata.modals?.settings.isOnlyDM && !command.userdata.modals?.settings.isOnlyGuilds && command.inGuild()) {
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: 'Данное модальное окно можно использовать только в личных сообщениях!'
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return false;
  }

  return true;
};

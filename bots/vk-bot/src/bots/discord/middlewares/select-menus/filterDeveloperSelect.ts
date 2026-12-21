import { Command } from '~/types/commands.types';
import ClientDiscord from '~/structures/ClientDiscord';
import sendDiscord from '~/structures/SendDiscord';
import { generateEmbedError } from '~/helpers/embeds';
import { MessageFlags } from 'discord.js';

export default (command: Command<'select'>) => {
  const client = command.client as ClientDiscord;
  if (command.userdata.selectmenu?.settings.devOnly === true && !client.isDeveloper(`${command.userdata.executor?.id}`)) {
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: 'Данное меню недоступно Вам!'
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return false;
  }

  return true;
};

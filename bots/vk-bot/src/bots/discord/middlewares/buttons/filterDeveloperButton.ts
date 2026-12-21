import { Command } from '~/types/commands.types';
import { generateEmbedError } from '~/helpers/embeds';
import { MessageFlags } from 'discord.js';
import ClientDiscord from '~/structures/ClientDiscord';
import sendDiscord from '~/structures/SendDiscord';

export default async (command: Command<'button'>) => {
  const client = command.client as ClientDiscord;
  if (command.userdata.button?.settings.devOnly && !client.isDeveloper(`${command.userdata.executor?.id}`)) {
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: 'Данная кнопка недоступна Вам!'
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return false;
  }

  return true;
};

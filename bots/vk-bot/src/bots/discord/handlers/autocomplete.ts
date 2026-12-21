import { Command } from '~/types/commands.types';
import { AutocompleteInteraction } from 'discord.js';
import logger from '~/logger';
import ClientDiscord from '~/structures/ClientDiscord';
import ClientError from '~/structures/ClientError';

export default async (command: Command<'autocomplete'>) => {
  const client = command.client as ClientDiscord;
  if (!(command instanceof AutocompleteInteraction)) {
    return;
  }

  if (!client.isLoadCommands) {
    await command.respond([]);
    return;
  }

  if (!command.userdata.autocomplete) {
    return;
  }

  try {
    await command.userdata.autocomplete?.execute(command);
  } catch (err: any) {
    if (err instanceof ClientError) {
      return await command.respond([]);
    } else {
      logger.error(err);
      return await command.respond([]);
    }
  }
};

import { Command } from '~/types/commands.types';
import { AutocompleteInteraction } from 'discord.js';
import ClientDiscord from '~/structures/ClientDiscord';

export default (command: Command<'autocomplete'>) => {
  if (!(command instanceof AutocompleteInteraction)) {
    return false;
  }

  const client = command.client as ClientDiscord;
  if (command.userdata.autocomplete?.settings.devOnly === true && !client.isDeveloper(`${command.userdata.executor?.id}`)) {
    command.respond([]);
    return false;
  }

  return true;
};

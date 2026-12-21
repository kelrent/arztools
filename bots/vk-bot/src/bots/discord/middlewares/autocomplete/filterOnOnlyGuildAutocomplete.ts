import { Command } from '~/types/commands.types';
import { AutocompleteInteraction } from 'discord.js';

export default (command: Command<'autocomplete'>) => {
  if (!(command instanceof AutocompleteInteraction)) {
    return false;
  }

  if (!command.userdata.autocomplete?.settings.isOnlyDM && command.userdata.autocomplete?.settings.isOnlyGuilds && !command.inGuild()) {
    command.respond([]);
    return false;
  }

  return true;
};

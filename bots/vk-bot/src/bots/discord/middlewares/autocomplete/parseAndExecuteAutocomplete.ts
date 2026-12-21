import { Command } from '~/types/commands.types';
import { AutocompleteInteraction } from 'discord.js';
import ClientDiscord from '~/structures/ClientDiscord';

export default (command: Command<'autocomplete'>) => {
  const client = command.client as ClientDiscord;
  if (!(command instanceof AutocompleteInteraction)) {
    return false;
  }

  const focusedOption = command.options.getFocused(true);

  const commandName = `${command.commandName}-${focusedOption.name}`;
  const baseAutocomplete = client.getInteraction('autocomplete', commandName);

  if (!baseAutocomplete) {
    command.respond([]);

    return false;
  }

  command.userdata.cmdName = commandName;
  command.userdata.autocomplete = baseAutocomplete;

  return true;
};

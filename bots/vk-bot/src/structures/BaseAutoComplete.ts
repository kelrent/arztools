import type { Command, IBuilderAutoComplete, ISettingsDiscordCommand } from '~/types';
import { AutocompleteInteraction } from 'discord.js';
import { BaseExecutor } from './BaseExecutor';

export default abstract class BaseContextMenus extends BaseExecutor<Command<'autocomplete'>, [], IBuilderAutoComplete, ISettingsDiscordCommand> {
  public override async execute(command: Command<'autocomplete'>): Promise<void> {
    if (!(command instanceof AutocompleteInteraction)) {
      return;
    }

    await super.execute(command);
  }

  protected abstract override cmd(command: Command<'autocomplete'>): Promise<void>;
}

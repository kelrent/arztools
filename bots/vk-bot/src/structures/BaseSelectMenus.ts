import type { Command, IBuilderCommand, ISettingsDiscordCommand } from '~/types';
import { BaseExecutor } from './BaseExecutor.js';

export default abstract class BaseSelectMenus extends BaseExecutor<Command<'select'>, [], IBuilderCommand, ISettingsDiscordCommand> {
  public override async execute(command: Command<'select'>): Promise<void> {
    if (!('isAnySelectMenu' in command && command.isAnySelectMenu())) {
      return;
    }

    if (this.settings?.isDeferReply && !command.deferred) {
      await command.deferReply({
        flags: this.settings.isEphemeral ? ['Ephemeral'] : []
      });
    }

    await super.execute(command);
  }

  protected abstract override cmd(command: Command<'select'>): Promise<void>;
}

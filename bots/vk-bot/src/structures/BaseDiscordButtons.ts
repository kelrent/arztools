import type { Command, IBuilderCommand, ISettingsDiscordCommand } from '~/types';
import { BaseExecutor } from './BaseExecutor';
import { ButtonInteraction } from 'discord.js';

export default abstract class BaseDiscordButtons extends BaseExecutor<Command<'button'>, [], IBuilderCommand, ISettingsDiscordCommand> {
  public override async execute(command: Command<'button'>): Promise<void> {
    if (!(command instanceof ButtonInteraction)) {
      return;
    }

    if (this.settings.isDeferReply && !command.deferred) {
      await command.deferReply({ flags: this.settings.isEphemeral ? ['Ephemeral'] : [] });
    }

    await super.execute(command);
  }

  protected abstract override cmd(command: Command<'button'>): Promise<void>;
}

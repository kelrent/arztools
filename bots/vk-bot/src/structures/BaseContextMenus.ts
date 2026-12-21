import type { Command, BuilderCommand, ISettingsDiscordCommand } from '~/types';
import { BaseExecutor } from './BaseExecutor';
import { ContextMenuCommandInteraction } from 'discord.js';

export default abstract class BaseContextMenus extends BaseExecutor<Command<'context'>, [], BuilderCommand, ISettingsDiscordCommand> {
  public override async execute(command: Command<'context'>): Promise<void> {
    if (!(command instanceof ContextMenuCommandInteraction)) {
      return;
    }

    if (this.settings.isDeferReply && !command.deferred) {
      await command.deferReply({ flags: this.settings.isEphemeral ? ['Ephemeral'] : [] });
    }

    await super.execute(command);
  }

  protected abstract override cmd(command: Command<'context'>): Promise<void>;
}

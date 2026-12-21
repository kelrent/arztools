import type { Command, IBuilderCommand, ISettingsDiscordCommand } from '~/types';
import { BaseExecutor } from './BaseExecutor';
import { ModalSubmitInteraction } from 'discord.js';

export default abstract class BaseModals extends BaseExecutor<Command<'modal'>, [], IBuilderCommand, ISettingsDiscordCommand> {
  public override async execute(command: Command<'modal'>): Promise<void> {
    if (!(command instanceof ModalSubmitInteraction)) {
      return;
    }

    await super.execute(command);
  }

  protected abstract override cmd(command: Command<'modal'>): Promise<void>;
}

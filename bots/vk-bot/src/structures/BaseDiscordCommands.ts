import type { BuilderCommand, Command, IBaseParams, ISettingsDiscordCommand, TValueArgs } from '~/types';
import { ChatInputCommandInteraction, Message } from 'discord.js';
import { BaseExecutor } from './BaseExecutor';

export default abstract class BaseDiscordCommands extends BaseExecutor<Command<'anyCommand'>, string[] | Record<string, TValueArgs> | null, BuilderCommand, ISettingsDiscordCommand> {
  protected constructor(params: IBaseParams<BuilderCommand>) {
    super(params);
  }

  public override async execute(command: Command<'anyCommand'>, ...args: []): Promise<void> {
    await this.maybeDefer(command);
    await super.execute(command, ...args);
  }

  protected async maybeDefer(command: Command<'anyCommand'>) {
    if (command instanceof ChatInputCommandInteraction && this.settings?.isDeferReply && !command.deferred) {
      await command.deferReply({
        flags: this.settings.isEphemeral ? ['Ephemeral'] : []
      });
    }
  }
  async executeInteraction(interaction: Command<'slash'>, args: Record<string, TValueArgs> | null) {
    await this.checkAndRun(interaction, args);
  }

  async executeMessage(message: Command<'message'>, args: string[] | null) {
    await this.checkAndRun(message, args);
  }

  private async checkAndRun(command: Command<'anyCommand'>, args: string[] | Record<string, TValueArgs> | null) {
    if (this.checkArgs && command instanceof Message) {
      args = await this.checkArgs(command, args);
    }

    await this.cmd(command, args);
  }

  protected checkArgs?(message: Message, args: string[] | Record<string, TValueArgs> | null): Promise<Record<string, TValueArgs>>;

  protected abstract override cmd(command: Command<'anyCommand'>, args: string[] | Record<string, TValueArgs> | null): Promise<void>;
}

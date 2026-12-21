import { TelegramClient } from 'telegram';

export interface CommandData {
  name: string;
  description: string;
}

export interface CommandSettings {
  aliases?: string[];
  cooldown?: number;
  disabled?: boolean;
}

export interface CommandContext {
  message: any;
  client: TelegramClient;
  chatId: any;
  userId?: any;
  user?: any;
}

export abstract class BaseCommand {
  public readonly data: CommandData;
  public readonly settings: CommandSettings;

  constructor(options: { data: CommandData; settings: CommandSettings }) {
    this.data = options.data;
    this.settings = options.settings;
  }

  public abstract execute(ctx: CommandContext, args?: string[]): Promise<void>;

  public getName(): string {
    return this.data.name;
  }

  public getDescription(): string {
    return this.data.description;
  }

  public getAliases(): string[] {
    return this.settings.aliases || [];
  }

  public getCooldown(): number {
    return this.settings.cooldown || 0;
  }

  public isDisabled(): boolean {
    return this.settings.disabled || false;
  }
}

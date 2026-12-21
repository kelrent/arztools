import { MessageContext } from 'vk-io';
import { ICommandInfoVK, IConstructorParams, ISettingsCommand, TBeforeExecuteFunction } from '~/types';

abstract class BaseCommand {
  private readonly beforeExecute: TBeforeExecuteFunction[];
  settings: ISettingsCommand;
  data: ICommandInfoVK;

  protected constructor({ beforeExecute, settings, data }: IConstructorParams) {
    this.beforeExecute = beforeExecute;
    this.settings = settings;
    this.data = data;
  }

  protected abstract cmd(ctx: MessageContext, args: string[] | null): Promise<void>;

  async execute(ctx: MessageContext, args: string[] | null) {
    if (Array.isArray(this.beforeExecute)) {
      const functions = this.beforeExecute.filter((fn) => typeof fn === 'function');

      for (const fn of functions) {
        fn.call(this, ctx);
      }
    }

    await this.cmd(ctx, args);
  }
}

export default BaseCommand;

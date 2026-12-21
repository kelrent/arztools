import { ICommandInfoVK, IConstructorParamsButton, ISettingsButton, TBeforeExecuteFunction } from '~/types';
import { MessageContext, MessageEventContext } from 'vk-io';

abstract class BaseButton {
  private readonly beforeExecute: TBeforeExecuteFunction[];
  settings: ISettingsButton;
  data: ICommandInfoVK;
  type: 'text' | 'callback';

  protected constructor({ beforeExecute, settings, data }: IConstructorParamsButton) {
    this.beforeExecute = beforeExecute;
    this.settings = settings;
    this.data = data;
    this.type = settings.type;
  }

  protected abstract cmd(ctx: MessageContext | MessageEventContext, args: string[] | null): Promise<void>;

  async execute(ctx: MessageContext | MessageEventContext, args: string[] | null) {
    if (Array.isArray(this.beforeExecute)) {
      const functions = this.beforeExecute.filter((fn) => typeof fn === 'function');

      for (const fn of functions) {
        fn.call(this, ctx as any);
      }
    }

    await this.cmd(ctx, args);
  }
}

export default BaseButton;

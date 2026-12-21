type BeforeExecuteFn<T> = (command: T) => boolean | Promise<boolean>;

interface BaseParams<TCommand, TSettings, TData> {
  data: TData;
  settings?: TSettings;
  beforeExecute?: Array<BeforeExecuteFn<TCommand>>;
}

export abstract class BaseExecutor<TCommand = void, TArgs = undefined, TData = undefined, TSettings = undefined> {
  private readonly beforeExecute: BeforeExecuteFn<TCommand>[];
  public readonly data: TData;
  public readonly settings: TSettings;

  protected constructor(params: BaseParams<TCommand, TSettings, TData>) {
    this.data = params.data;
    this.settings = params.settings as TSettings;
    this.beforeExecute = Array.isArray(params.beforeExecute) ? params.beforeExecute : [];
  }

  /**
   * Основная логика исполнителя. Должна быть реализована в наследнике.
   */
  protected abstract cmd(command: TCommand, args?: TArgs): void | Promise<void>;

  /**
   * Запускает beforeExecute-функции, затем cmd.
   */
  public async execute(command: TCommand, args?: TArgs): Promise<void> {
    for (const fn of this.beforeExecute) {
      const ok = await fn.call(this, command);

      if (!ok) {
        return;
      }
    }

    await this.cmd(command, args);
  }
}

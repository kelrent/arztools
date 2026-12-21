import type { IBuilderCommand } from '~/types';
import { BaseExecutor } from './BaseExecutor';
export default abstract class BaseModule extends BaseExecutor<void, [], IBuilderCommand, undefined> {
  protected abstract override cmd(): void | Promise<void>;
}

import type { ICronData } from '~/types';
import { BaseExecutor } from './BaseExecutor.js';

export default abstract class BaseCron extends BaseExecutor<void, [], ICronData, undefined> {
  protected abstract override cmd(): void | Promise<void>;
}

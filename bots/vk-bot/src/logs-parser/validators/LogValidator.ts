import { LogEntry } from '../types';
import { INVALID_LOG_TYPES } from '../constants';

export class LogValidator {
  isValidLog(log: LogEntry): boolean {
    for (const rule of INVALID_LOG_TYPES) {
      if (log.type === rule.type && rule.condition(log.raw)) {
        return false;
      }
    }

    return true;
  }

  matchesTypeFilter(log: LogEntry, skipTypes?: string[]): boolean {
    if (!skipTypes || skipTypes.length === 0) {
      return true;
    }

    return !skipTypes.includes(log.type);
  }
}

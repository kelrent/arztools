import logger from '~/logger';
import { RetryOptions } from '../types';
import { RETRY_CONFIG, JITTER_FACTOR, CIRCUIT_BREAKER_RESET_TIME } from '../constants';

interface CircuitBreakerState {
  failures: number;
  lastFailureTime: number;
  isOpen: boolean;
}

export class RetryService {
  private circuitBreakers: Map<string, CircuitBreakerState> = new Map();

  async executeWithRetry<T>(operation: () => Promise<T>, options: RetryOptions = {}, signal?: AbortSignal, operationId?: string): Promise<T> {
    const maxAttempts = options.maxAttempts ?? RETRY_CONFIG.maxAttempts;
    const delays = options.customDelays ?? RETRY_CONFIG.delays;

    let lastError: Error;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (signal?.aborted) {
        throw new Error('canceled');
      }

      if (operationId && this.isCircuitOpen(operationId)) {
        throw new Error('Circuit breaker is open - too many failures');
      }

      try {
        const result = await operation();

        if (operationId) {
          this.recordSuccess(operationId);
        }

        return result;
      } catch (error) {
        lastError = error as Error;

        if (!this.shouldRetry(error as Error, attempt, maxAttempts)) {
          throw error;
        }

        if (operationId) {
          this.recordFailure(operationId);
        }

        if (options.onRetry) {
          options.onRetry(attempt + 1, error as Error);
        }

        if (attempt < maxAttempts - 1) {
          const delay = this.calculateDelay(attempt, delays);
          logger.info(`Попытка ${attempt + 1}/${maxAttempts} не удалась. Повтор через ${delay}мс`);
          await this.delay(delay, signal);
        }
      }
    }

    throw lastError!;
  }

  private shouldRetry(error: Error, attempt: number, maxAttempts: number): boolean {
    if (attempt >= maxAttempts - 1) {
      return false;
    }

    const errorCode = (error as any).code;
    if (errorCode && RETRY_CONFIG.retryableErrors.includes(errorCode)) {
      return true;
    }

    const statusFromResponse = (error as any).response?.status;
    if (statusFromResponse && RETRY_CONFIG.retryableStatusCodes.includes(statusFromResponse)) {
      return true;
    }

    const statusFromError = (error as any).status;
    if (statusFromError && RETRY_CONFIG.retryableStatusCodes.includes(statusFromError)) {
      return true;
    }

    const message = error.message?.toLowerCase() || '';
    const retryablePatterns = ['timeout', 'network', 'econnreset', 'enotfound', 'etimedout', 'too many requests'];

    return retryablePatterns.some((pattern) => message.includes(pattern));
  }

  private calculateDelay(attempt: number, delays: readonly number[]): number {
    const baseDelay = delays[attempt] ?? delays[delays.length - 1];
    const jitter = baseDelay * JITTER_FACTOR * (Math.random() * 2 - 1);
    return Math.floor(baseDelay + jitter);
  }

  private isCircuitOpen(operationId: string): boolean {
    if (!RETRY_CONFIG.enableCircuitBreaker) {
      return false;
    }

    const state = this.circuitBreakers.get(operationId);
    if (!state || !state.isOpen) {
      return false;
    }

    const timeSinceLastFailure = Date.now() - state.lastFailureTime;
    if (timeSinceLastFailure > CIRCUIT_BREAKER_RESET_TIME) {
      state.isOpen = false;
      state.failures = 0;
      return false;
    }

    return true;
  }

  private recordFailure(operationId: string): void {
    if (!RETRY_CONFIG.enableCircuitBreaker) {
      return;
    }

    const state = this.circuitBreakers.get(operationId) || {
      failures: 0,
      lastFailureTime: 0,
      isOpen: false
    };

    state.failures++;
    state.lastFailureTime = Date.now();

    if (state.failures >= (RETRY_CONFIG.circuitBreakerThreshold || 5)) {
      state.isOpen = true;
    }

    this.circuitBreakers.set(operationId, state);
  }

  private recordSuccess(operationId: string): void {
    if (!RETRY_CONFIG.enableCircuitBreaker) {
      return;
    }

    const state = this.circuitBreakers.get(operationId);
    if (state) {
      state.failures = 0;
      state.isOpen = false;
    }
  }

  private delay(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      if (signal?.aborted) {
        reject(new Error('canceled'));
        return;
      }

      const timeout = setTimeout(() => {
        if (signal) {
          signal.removeEventListener('abort', abortHandler);
        }

        resolve();
      }, ms);

      const abortHandler = () => {
        clearTimeout(timeout);
        reject(new Error('canceled'));
      };

      if (signal) {
        signal.addEventListener('abort', abortHandler, { once: true });
      }
    });
  }
}

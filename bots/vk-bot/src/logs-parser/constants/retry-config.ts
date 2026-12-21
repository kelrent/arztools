import { RetryConfig } from '../types';

export const RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  delays: [15_000, 30_000, 60_000],
  retryableStatusCodes: [429, 502, 503, 504],
  retryableErrors: ['ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'ECONNREFUSED'],
  enableCircuitBreaker: true,
  circuitBreakerThreshold: 5
} as const;

export const JITTER_FACTOR = 0.1;
export const CIRCUIT_BREAKER_RESET_TIME = 60_000;

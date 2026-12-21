import { TypeFilters } from './filters.types';

export type AllowArray<T> = T | T[];
export type Nullable<T> = T | null;

export type ProjectType = 'Arizona RP' | 'Rodina RP';

export interface ServerInfo {
  number: number;
  project: ProjectType;
  logsUrl: string;
  cookie: string;
}

export interface LogIp {
  regIp: string;
  lastIp: string;
}

export interface LogData {
  nickname: string;
  raw_data: [string, string][];
  parsed_data: {
    uid?: number;
    money?: number;
    bank?: number;
    az?: number;
    vccoin?: number;
    ba1?: number;
    ba2?: number;
    ba3?: number;
    ba4?: number;
    ba5?: number;
    ba6?: number;
    depozit?: number;
    admlvl?: number;
  };
  ip: LogIp;
}

export interface LogEntry {
  date: string;
  type: TypeFilters | 'unknown';
  raw: string;
  data: LogData[];
}

export interface ProgressCallback {
  (currentPage: number, maxPage: number): void;
}

export interface LogsGetParams {
  server?: number;
  type?: TypeFilters | TypeFilters[];
  skip_type?: TypeFilters | TypeFilters[];
  sort?: 'desc' | 'asc';
  min_period?: string | Date;
  max_period?: string | Date;
  player?: string | number;
  ip?: string;
  count?: number;
  limit?: number;
  page?: number;
  auto_next_page?: boolean;
  abortKey?: string;
}

export interface LogsGetResponse {
  query: [string, string][];
  player: LogData | null;
  logs: LogEntry[];
  current_page: number;
  max_page: number;
}

export interface LogTypePattern {
  readonly pattern: RegExp;
  readonly type: TypeFilters;
  readonly priority?: number;
}

export interface RetryConfig {
  readonly maxAttempts: number;
  readonly delays: readonly number[];
  readonly retryableStatusCodes: readonly number[];
  readonly retryableErrors: readonly string[];
  readonly enableCircuitBreaker?: boolean;
  readonly circuitBreakerThreshold?: number;
}

export interface RetryOptions {
  maxAttempts?: number;
  customDelays?: number[];
  onRetry?: (attempt: number, error: Error) => void;
}

export interface HttpClientConfig {
  baseURL: string;
  cookie: string;
  timeout?: number;
  validateStatus?: ((status: number) => boolean) | null;
}

export interface CacheConfig {
  enabled: boolean;
  defaultTTL: number;
}

export interface LogsParserConfig {
  httpClient: HttpClientConfig;
  cache?: CacheConfig;
  retry?: Partial<RetryConfig>;
  logging?: {
    enableFileLogging?: boolean;
    logFilePath?: string;
  };
}

export interface ValidationRule {
  name: string;
  validate: (log: any) => boolean;
}

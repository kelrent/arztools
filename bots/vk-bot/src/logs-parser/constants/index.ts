export const SERVER_RANGES = {
  ARIZONA_RP: { min: 0, max: 199 },
  RODINA_RP: { min: 500, max: 699 },
  VICE_CITY: [201, 1000]
} as const;

export const RODINA_SERVER_OFFSET = 500;
export const DEFAULT_PAGE_DELAY = 2000;
export const DEFAULT_REQUEST_TIMEOUT = 180000;

export const PARSER_POOL_SIZE = 3;

export const SERVER_NUMBER_NORMALIZATION = {
  VICE_CITY_NORMALIZED: 201,
  VICE_CITY_ALIAS: 1000
} as const;

export * from './log-types.config';
export * from './retry-config';

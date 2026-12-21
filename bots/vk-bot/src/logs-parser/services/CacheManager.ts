import crypto from 'crypto';
import CacheService from '~/services/cache.service';
import { LogsGetParams, LogsGetResponse } from '../types';
import { normalizeDateForCache } from '../utils/date-utils';

export class CacheManager {
  private readonly keyPrefix = 'logs:parser';
  private readonly defaultTTL = process.env.NODE_ENV === 'development' ? 30 : 600;

  generateCacheKey(params: Omit<LogsGetParams, 'page' | 'auto_next_page'>): string {
    const keyObject: Record<string, any> = {};

    if (params.server !== undefined) {
      keyObject.server = params.server;
    }

    if (params.type !== undefined) {
      keyObject.type = Array.isArray(params.type) ? params.type.sort().join(',') : params.type;
    }

    if (params.skip_type !== undefined) {
      keyObject.skip_type = Array.isArray(params.skip_type) ? params.skip_type.sort().join(',') : params.skip_type;
    }

    if (params.sort !== undefined) {
      keyObject.sort = params.sort;
    }

    if (params.min_period !== undefined) {
      keyObject.min_period = normalizeDateForCache(params.min_period);
    }

    if (params.max_period !== undefined) {
      keyObject.max_period = normalizeDateForCache(params.max_period);
    }

    if (params.player !== undefined) {
      keyObject.player = params.player;
    }

    if (params.ip !== undefined) {
      keyObject.ip = params.ip;
    }

    if (params.count !== undefined) {
      keyObject.count = params.count;
    }

    if (params.limit !== undefined) {
      keyObject.limit = params.limit;
    }

    const sortedKeys = Object.keys(keyObject).sort();
    const stableString = sortedKeys.map((key) => `${key}=${keyObject[key]}`).join('&');

    const hash = crypto.createHash('md5').update(stableString).digest('hex');

    return `${this.keyPrefix}:${hash}`;
  }

  async get(key: string): Promise<LogsGetResponse | null> {
    return CacheService.get<LogsGetResponse>(key);
  }

  async set(key: string, data: LogsGetResponse, ttl?: number): Promise<boolean> {
    return CacheService.set(key, data, {
      lifetime: ttl ?? this.defaultTTL
    });
  }

  async has(key: string): Promise<boolean> {
    return CacheService.has(key);
  }

  async invalidate(key: string): Promise<boolean> {
    return CacheService.del(key);
  }

  async invalidateByParams(params: Partial<LogsGetParams>): Promise<void> {
    const key = this.generateCacheKey(params);
    await this.invalidate(key);
  }
}

import { TypeFilters } from '../types';
import { LOG_TYPE_PATTERNS } from '../constants';

export class TypeDetector {
  private cache: Map<string, TypeFilters | 'unknown'> = new Map();
  private readonly cacheSize = 1000;

  detectType(raw: string): TypeFilters | 'unknown' {
    const cached = this.cache.get(raw);
    if (cached !== undefined) {
      return cached;
    }

    const sortedPatterns = [...LOG_TYPE_PATTERNS].sort((a, b) => (b.priority || 0) - (a.priority || 0));

    for (const { pattern, type } of sortedPatterns) {
      if (pattern.test(raw)) {
        this.addToCache(raw, type);
        return type;
      }
    }

    this.addToCache(raw, 'unknown');
    return 'unknown';
  }

  private addToCache(raw: string, type: TypeFilters | 'unknown'): void {
    if (this.cache.size >= this.cacheSize) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey !== undefined) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(raw, type);
  }
}

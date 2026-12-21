import logger from '~/logger';
import BaseService from '~/structures/BaseService';

type CacheValue = string | number | boolean | object | any[];
type CacheOptions = {
  lifetime?: number;
  nx?: boolean;
  xx?: boolean;
};

class CacheService extends BaseService {
  /**
   * Время хранения кеша в секундах по умолчанию
   *
   * `default`: 3600 sec (1 hour)
   */
  public readonly DEFAULT_CACHE_TIME = 3600;

  /**
   * Префикс для всех ключей, создаваемых ботом
   *
   * Позволяет изолировать данные бота от других приложений
   */
  private readonly KEY_PREFIX = process.env.NODE_ENV === 'development' ? 'dev-bot:' : 'bot:';

  /**
   * Сохраняет данные в кеш с поддержкой базовых типов:
   * строки, числа, булевы значения, объекты и массивы
   *
   * @param key Ключ значения
   * @param data Данные для записи в кеш
   * @param options Опции кеширования
   */
  async set(key: string, data: CacheValue, options: CacheOptions = {}): Promise<boolean> {
    try {
      const fullKey = this.KEY_PREFIX + key;
      const lifetime = options.lifetime ?? this.DEFAULT_CACHE_TIME;
      let value: string;

      if (typeof data === 'string' || typeof data === 'number' || typeof data === 'boolean') {
        value = data.toString();
      } else {
        value = JSON.stringify(data, (_, val) => (typeof val === 'bigint' ? val.toString() : val));
      }

      const setOptions: any = { EX: lifetime };

      if (options.nx) setOptions.NX = true;

      if (options.xx) setOptions.XX = true;

      await this.redis.set(fullKey, value, setOptions);
      return true;
    } catch (error) {
      logger.error(`Ошибка Redis SET для "${key}":`, error);
      return false;
    }
  }

  /**
   * Получает данные из кеша с автоматическим определением типа
   *
   * @param key Ключ значения
   * @return Данные из кеша или null
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const fullKey = this.KEY_PREFIX + key;
      const data = await this.redis.get(fullKey);
      if (data === null) {
        return null;
      }

      try {
        return JSON.parse(data) as T;
      } catch {
        return data as T;
      }
    } catch (error) {
      logger.error(`Ошибка Redis GET для "${key}":`, error);
      return null;
    }
  }

  /**
   * Проверяет наличие ключа в кеше
   *
   * @param key Ключ значения
   * @return true, если ключ существует, иначе false
   */
  async has(key: string): Promise<boolean> {
    try {
      const fullKey = this.KEY_PREFIX + key;
      const result = await this.redis.exists(fullKey);
      return result === 1;
    } catch (error) {
      logger.error(`Ошибка Redis EXISTS для "${key}":`, error);
      return false;
    }
  }

  /**
   * Удаляет значение из кеша по ключу
   *
   * @param key Ключ значения
   */
  async del(key: string): Promise<boolean> {
    try {
      const fullKey = this.KEY_PREFIX + key;
      await this.redis.del(fullKey);
      return true;
    } catch (error) {
      logger.error(`Ошибка Redis DEL для "${key}":`, error);
      return false;
    }
  }

  /**
   * Обновляет время жизни ключа
   *
   * @param key Ключ значения
   * @param lifetime Новое время жизни (в секундах)
   */
  async expire(key: string, lifetime: number): Promise<boolean> {
    try {
      const fullKey = this.KEY_PREFIX + key;
      await this.redis.expire(fullKey, lifetime);
      return true;
    } catch (error) {
      logger.error(`Ошибка Redis EXPIRE для "${key}":`, error);
      return false;
    }
  }

  /**
   * Получает время жизни ключа в секундах
   *
   * @param key Ключ значения
   * @return Время жизни в секундах или -1 если ключ не существует
   */
  async ttl(key: string): Promise<number> {
    try {
      const fullKey = this.KEY_PREFIX + key;
      return await this.redis.ttl(fullKey);
    } catch (error) {
      logger.error(`Ошибка Redis TTL для "${key}":`, error);
      return -1;
    }
  }

  /**
   * Увеличивает числовое значение в кеше на указанную величину
   *
   * @param key Ключ значения
   * @param increment Величина увеличения (по умолчанию 1)
   * @return Новое значение после увеличения
   */
  async increment(key: string, increment: number = 1): Promise<number | null> {
    try {
      const fullKey = this.KEY_PREFIX + key;
      return await this.redis.incrBy(fullKey, increment);
    } catch (error) {
      logger.error(`Ошибка Redis INCRBY для "${key}":`, error);
      return null;
    }
  }

  /**
   * Уменьшает числовое значение в кеше на указанную величину
   *
   * @param key Ключ значения
   * @param decrement Величина уменьшения (по умолчанию 1)
   * @return Новое значение после уменьшения
   */
  async decrement(key: string, decrement: number = 1): Promise<number | null> {
    try {
      const fullKey = this.KEY_PREFIX + key;
      return await this.redis.decrBy(fullKey, decrement);
    } catch (error) {
      logger.error(`Ошибка Redis DECRBY для "${key}":`, error);
      return null;
    }
  }

  /**
   * Получает несколько значений по ключам одновременно
   *
   * @param keys Массив ключей
   * @return Объект с парами ключ-значение
   */
  async mget<T>(keys: string[]): Promise<Record<string, T | null>> {
    try {
      const fullKeys = keys.map((key) => this.KEY_PREFIX + key);
      const values = await this.redis.mGet(fullKeys);

      const result: Record<string, T | null> = {};
      keys.forEach((key, index) => {
        const value = values[index];
        if (value === null) {
          result[key] = null;
        } else {
          try {
            result[key] = JSON.parse(value) as T;
          } catch {
            result[key] = value as T;
          }
        }
      });

      return result;
    } catch (error) {
      logger.error(`Ошибка Redis MGET для ключей:`, error);
      return {};
    }
  }

  /**
   * Сохраняет несколько значений одновременно
   *
   * @param data Объект с парами ключ-значение
   * @param lifetime Время жизни для всех ключей
   */
  async mset(data: Record<string, CacheValue>, lifetime: number = this.DEFAULT_CACHE_TIME): Promise<boolean> {
    try {
      const pipeline = this.redis.multi();

      Object.entries(data).forEach(([key, value]) => {
        const fullKey = this.KEY_PREFIX + key;
        let stringValue: string;

        if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
          stringValue = value.toString();
        } else {
          stringValue = JSON.stringify(value, (_, val) => (typeof val === 'bigint' ? val.toString() : val));
        }

        pipeline.setEx(fullKey, lifetime, stringValue);
      });

      await pipeline.exec();
      return true;
    } catch (error) {
      logger.error('Ошибка Redis MSET:', error);
      return false;
    }
  }

  /**
   * Очищает весь кеш, созданный ботом
   */
  async clearAll(): Promise<boolean> {
    try {
      let cursor = '0';

      do {
        const { cursor: nextCursor, keys } = await this.redis.scan(cursor, {
          MATCH: `${this.KEY_PREFIX}*`,
          COUNT: 100
        });

        cursor = nextCursor;

        if (keys.length > 0) {
          await this.redis.del(keys);
        }
      } while (cursor !== '0');

      return true;
    } catch (error) {
      logger.error('Ошибка Redis PURGE:', error);
      return false;
    }
  }
}

export default new CacheService();

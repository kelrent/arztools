import { createClient } from 'redis';
import { DB_DSN_REDIS } from '~/envs';
import logger from '~/logger';
import fs from 'fs';
import path from 'path';

const redisClient = createClient({ url: DB_DSN_REDIS });

try {
  await redisClient.connect();
  logger.success('Подключение к Redis выполнено!');
} catch (error) {
  logger.error('Не удалось подключиться к Redis:', error);
  throw Object.assign(new Error('Connection failed: redis'), { service: 'redis', cause: error });
}

const redisLogPath = path.join(import.meta.dirname, '..', '..', '..', 'debug', 'redis', 'redis.log');

const writeRedisLog = (message: string) => {
  try {
    const dir = path.dirname(redisLogPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.appendFileSync(redisLogPath, `${new Date().toISOString()} ${message}\n`);
  } catch { }
};

const redis = process.env.NODE_ENV === 'development'
  ? {
    get: async (key: string) => {
      const result = await redisClient.get(key);
      writeRedisLog(`[GET] ${key} -> ${result}`);
      return result;
    },
    set: async (key: string, value: string, options?: any) => {
      writeRedisLog(`[SET] ${key} (args: ${value}, ${JSON.stringify(options)})`);
      return await redisClient.set(key, value, options);
    },
    del: async (key: string | string[]) => {
      writeRedisLog(`[DEL] ${key}`);
      return await redisClient.del(key);
    },
    exists: async (key: string) => {
      const result = await redisClient.exists(key);
      writeRedisLog(`[EXISTS] ${key} -> ${result}`);
      return result;
    },
    expire: async (key: string, seconds: number) => {
      writeRedisLog(`[EXPIRE] ${key} (args: ${seconds})`);
      return await redisClient.expire(key, seconds);
    },
    ttl: async (key: string) => {
      const result = await redisClient.ttl(key);
      writeRedisLog(`[TTL] ${key} -> ${result}`);
      return result;
    },
    incrBy: async (key: string, increment: number) => {
      const result = await redisClient.incrBy(key, increment);
      writeRedisLog(`[INCRBY] ${key} -> ${result}`);
      return result;
    },
    decrBy: async (key: string, decrement: number) => {
      const result = await redisClient.decrBy(key, decrement);
      writeRedisLog(`[DECRBY] ${key} -> ${result}`);
      return result;
    },
    mGet: async (keys: string[]) => {
      const result = await redisClient.mGet(keys);
      writeRedisLog(`[MGET] найдено: ${result.filter(r => r !== null).length}/${keys.length}`);
      return result;
    },
    scan: async (cursor: string, options?: any) => {
      writeRedisLog(`[SCAN] ${cursor} (args: ${JSON.stringify(options)})`);
      return await redisClient.scan(cursor, options);
    },
    multi: () => {
      writeRedisLog('[MULTI]');
      return redisClient.multi();
    }
  }
  : redisClient;

export default redis;

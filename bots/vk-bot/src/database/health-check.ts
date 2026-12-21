import logger from '~/logger';
import auth from './databases/auth';
import tools from './databases/tools';
import admins from './databases/admins';
import leaders from './databases/leaders';
import prisma from './databases/main';

class DatabaseHealthChecker {
  private static instance: DatabaseHealthChecker;
  private healthStatus: Map<string, boolean> = new Map();
  private lastCheckTime: Map<string, number> = new Map();

  private constructor() {
    setInterval(() => {
      this.checkAllConnections();
    }, 30000);
  }

  public static getInstance(): DatabaseHealthChecker {
    if (!DatabaseHealthChecker.instance) {
      DatabaseHealthChecker.instance = new DatabaseHealthChecker();
    }

    return DatabaseHealthChecker.instance;
  }

  private async checkConnection(name: string, connection: any): Promise<boolean> {
    try {
      const startTime = Date.now();

      if (name === 'Prisma VKBot') {
        await connection.$queryRaw`SELECT 1`;
      } else if (name === 'Redis') {
        await connection.ping();
      } else {
        await connection.raw('SELECT 1');
      }

      const duration = Date.now() - startTime;

      this.healthStatus.set(name, true);
      this.lastCheckTime.set(name, Date.now());

      if (duration > 1000) {
        logger.warn(`Медленный ответ от ${name}: ${duration}ms`);
      }

      return true;
    } catch (error) {
      this.healthStatus.set(name, false);
      logger.error(`Ошибка проверки ${name}:`, error);
      return false;
    }
  }

  public async checkAllConnections(): Promise<void> {
    const connections: Array<{ name: string; connection: any }> = [
      { name: 'Arizona Auth', connection: auth },
      { name: 'Arizona Tools', connection: tools },
      { name: 'Arizona Admins', connection: admins },
      { name: 'Arizona Leaders', connection: leaders },
      { name: 'Prisma VKBot', connection: prisma }
    ];

    if (process.env.NODE_ENV !== 'development') {
      const { default: redis } = await import('./databases/redis');
      connections.push({ name: 'Redis', connection: redis });
    }

    const results = await Promise.allSettled(
      connections.map(async ({ name, connection }) => {
        return await this.checkConnection(name, connection);
      })
    );

    const failedConnections = results.map((result, index) => ({ result, name: connections[index].name })).filter(({ result }) => result.status === 'rejected' || result.value === false);

    if (failedConnections.length > 0) {
      logger.warn('Обнаружены проблемы с подключениями:', failedConnections.map(({ name }) => name).join(', '));
    }
  }

  public getHealthStatus(): Record<string, { healthy: boolean; lastCheck: number | null }> {
    const status: Record<string, { healthy: boolean; lastCheck: number | null }> = {};

    for (const [name, healthy] of this.healthStatus) {
      status[name] = {
        healthy,
        lastCheck: this.lastCheckTime.get(name) || null
      };
    }

    return status;
  }

  public async checkSpecificConnection(name: string): Promise<boolean> {
    let connection;
    let fullName;

    switch (name.toLowerCase()) {
      case 'auth':
        connection = auth;
        fullName = 'Arizona Auth';
        break;
      case 'tools':
        connection = tools;
        fullName = 'Arizona Tools';
        break;
      case 'admins':
        connection = admins;
        fullName = 'Arizona Admins';
        break;
      case 'leaders':
        connection = leaders;
        fullName = 'Arizona Leaders';
        break;
      case 'prisma':
        connection = prisma;
        fullName = 'Prisma VKBot';
        break;
      case 'redis':
        if (process.env.NODE_ENV === 'development') {
          logger.info('Redis отключен в development режиме');
          return true;
        }

        const { default: redis } = await import('./databases/redis');
        connection = redis;
        fullName = 'Redis';
        break;
      default:
        logger.error(`Неизвестное подключение: ${name}`);
        return false;
    }

    return await this.checkConnection(fullName, connection);
  }

  public async clearConnectionPool(name: string): Promise<boolean> {
    try {
      logger.info(`Очистка пула соединений ${name}...`);

      switch (name.toLowerCase()) {
        case 'prisma':
          await prisma.$disconnect();
          await prisma.$connect();
          break;
        case 'auth':
        case 'tools':
        case 'admins':
        case 'leaders':
          logger.warn(`Очистка пула для ${name} не поддерживается, полагайтесь на автоматическое управление knex`);
          break;
        case 'redis':
          if (process.env.NODE_ENV === 'development') {
            logger.info('Redis отключен в development режиме - очистка не требуется');
            return true;
          }

          logger.warn(`Очистка пула для Redis не поддерживается`);
          break;
        default:
          logger.error(`Неизвестное подключение: ${name}`);
          return false;
      }

      const isHealthy = await this.checkSpecificConnection(name);
      if (isHealthy) {
        logger.success(`Очистка пула ${name} выполнена успешно`);
      } else {
        logger.error(`Проблема после очистки пула ${name}`);
      }

      return isHealthy;
    } catch (error) {
      logger.error(`Ошибка при очистке пула ${name}:`, error);
      return false;
    }
  }
}

export { DatabaseHealthChecker };
export default DatabaseHealthChecker.getInstance();

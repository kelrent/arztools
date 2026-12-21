import { PrismaClient } from '@generated/prisma';
import logger from '~/logger';
import GuildExt from './extensions/guild';
import { DB_DSN_VKBOT } from '~/envs';

const client = new PrismaClient({
  datasources: {
    db: {
      url: DB_DSN_VKBOT
    }
  },
  log: [
    { level: 'query', emit: 'event' },
    { level: 'error', emit: 'event' },
    { level: 'info', emit: 'event' },
    { level: 'warn', emit: 'event' }
  ]
});

const prisma = client.$extends(GuildExt);

client.$on('error', (e) => {
  logger.error('Ошибка Prisma:', e);
});

client.$on('warn', (e) => {
  logger.warn('Предупреждение Prisma:', e);
});

const initPrisma = async () => {
  try {
    await prisma.$connect();
    logger.success('Подключение к Prisma выполнено!');
  } catch (error) {
    logger.error('Не удалось подключиться к Prisma:', error);
    throw error;
  }
};

try {
  await initPrisma();
} catch (error) {
  logger.error('Критическая ошибка подключения к Prisma:', error);
  process.exit(0);
}

export default prisma;

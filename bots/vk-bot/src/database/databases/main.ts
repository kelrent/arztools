import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import getOptionsConnectFromURL from '~/helpers/getOptionsConnectFromURL';
import { PrismaClient } from '@generated/prisma';
import logger from '~/logger';
import GuildExt from './extensions/guild';
import { DB_DSN_VKBOT } from '~/envs';

const credentials = getOptionsConnectFromURL(DB_DSN_VKBOT);
if (!credentials) throw new Error('Invalid DB_DSN_VKBOT');
const client = new PrismaClient({
  adapter: new PrismaMariaDb({
    host: credentials.host, port: credentials.port, user: credentials.user,
    password: credentials.password, database: credentials.database, connectionLimit: 5
  }),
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
  throw Object.assign(new Error('Connection failed: Prisma'), { service: 'Prisma', cause: error });
}

export default prisma;

import logger from '~/logger';
import knex from 'knex';
import getOptionsConnectFromURL from '~/helpers/getOptionsConnectFromURL';
import { DB_DSN_AUTH } from '~/envs';

const auth = knex({
  client: 'mysql',
  connection: {
    ...(getOptionsConnectFromURL(DB_DSN_AUTH) || {}),
    timezone: '+00:00',
    acquireTimeout: 60000,
    timeout: 60000,
    reconnect: false,
    supportBigNumbers: true,
    bigNumberStrings: true,
    dateStrings: false,
    debug: false,
    trace: false,
    multipleStatements: false,
    flags: ['-FOUND_ROWS'],
    ssl: false
  } as knex.Knex.StaticConnectionConfig,
  pool: {
    min: 1,
    max: 5,
    acquireTimeoutMillis: 30000,
    createTimeoutMillis: 10000,
    destroyTimeoutMillis: 5000,
    idleTimeoutMillis: 10000,
    reapIntervalMillis: 1000,
    createRetryIntervalMillis: 100,
    propagateCreateError: false
  },
  asyncStackTraces: true,
  debug: false
});

const initAuth = async () => {
  try {
    await auth.raw('SET SESSION wait_timeout = 604800');
    await auth.raw('SET SESSION interactive_timeout = 604800');
    await auth.raw('SET SESSION net_read_timeout = 120');
    await auth.raw('SET SESSION net_write_timeout = 120');
    await auth.raw('SET SESSION sql_mode = "STRICT_TRANS_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO"');
    await auth.raw('SET SESSION autocommit = 1');
    await auth.raw('SET SESSION character_set_client = utf8mb4');
    await auth.raw('SET SESSION character_set_connection = utf8mb4');
    await auth.raw('SET SESSION character_set_results = utf8mb4');
    logger.success('База данных Arizona Auth подключена!');
  } catch (error) {
    logger.error('Не удалось подключиться к базе данных Arizona Auth:', error);
    throw error;
  }
};

auth.on('query-error', (error: any) => {
  if (error.code === 'PROTOCOL_PACKETS_OUT_OF_ORDER' || error.code === 'ECONNRESET' || error.code === 'PROTOCOL_CONNECTION_LOST') {
    logger.warn('Ошибка соединения с Arizona Auth:', error.message);
  } else {
    logger.error('Ошибка запроса к Arizona Auth:', error);
  }
});

try {
  await initAuth();
} catch (error) {
  logger.error('Критическая ошибка подключения к Arizona Auth:', error);
  throw Object.assign(new Error('Connection failed: auth'), { service: 'auth', cause: error });
}

export default auth;

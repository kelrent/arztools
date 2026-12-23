import logger from '~/logger';
import knex from 'knex';
import getOptionsConnectFromURL from '~/helpers/getOptionsConnectFromURL';
import { DB_DSN_LEADERS } from '~/envs';

const leaders = knex({
  client: 'mysql',
  connection: {
    ...(getOptionsConnectFromURL(DB_DSN_LEADERS) || {}),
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

const initLeaders = async () => {
  try {
    await leaders.raw('SET SESSION wait_timeout = 604800');
    await leaders.raw('SET SESSION interactive_timeout = 604800');
    await leaders.raw('SET SESSION net_read_timeout = 120');
    await leaders.raw('SET SESSION net_write_timeout = 120');
    await leaders.raw('SET SESSION sql_mode = "STRICT_TRANS_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO"');
    await leaders.raw('SET SESSION autocommit = 1');
    await leaders.raw('SET SESSION character_set_client = utf8mb4');
    await leaders.raw('SET SESSION character_set_connection = utf8mb4');
    await leaders.raw('SET SESSION character_set_results = utf8mb4');
    logger.success('База данных Arizona Leaders подключена!');
  } catch (error) {
    logger.error('Не удалось подключиться к базе данных Arizona Leaders:', error);
    throw error;
  }
};

leaders.on('query-error', (error: any) => {
  if (error.code === 'PROTOCOL_PACKETS_OUT_OF_ORDER' || error.code === 'ECONNRESET' || error.code === 'PROTOCOL_CONNECTION_LOST') {
    logger.warn('Ошибка соединения с Arizona Leaders:', error.message);
  } else {
    logger.error('Ошибка запроса к Arizona Leaders:', error);
  }
});

try {
  if (!process.env.ZENO_LOCAL) await initLeaders();
} catch (error) {
  logger.error('Критическая ошибка подключения к Arizona Leaders:', error);
  throw Object.assign(new Error('Connection failed: leaders'), { service: 'leaders', cause: error });
}

export default leaders;

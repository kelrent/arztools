import { arizonaForumService, rodinaForumService } from './forum/forum-service';
import { updateAliases } from '~/forum/alias';
import logger from '~/logger';
import '~/database';

import '~/bots/vk';
import '~/bots/telegram';
if (process.env.NODE_ENV === 'production') {
  import('~/bots/discord');
}

import { DatabaseHealthChecker } from '~/database/health-check';

logger.start('Получение алиасов форумов...');
await updateAliases();

logger.start('Инициализация сервиса форума Arizona RP...');
await arizonaForumService.init();

logger.start('Инициализация сервиса форума Rodina RP...');
await rodinaForumService.init();

logger.start('Инициализация системы мониторинга баз данных...');
const healthChecker = DatabaseHealthChecker.getInstance();
await healthChecker.checkAllConnections();
logger.success('Система мониторинга баз данных запущена!');

process.on('uncaughtException', (error) => {
  logger.error(error);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error(reason, promise);
});

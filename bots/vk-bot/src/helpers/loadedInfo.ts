import BaseCron from '~/structures/BaseCron';
import BaseModule from '~/structures/BaseModule';
import logger from '~/logger';
import { Cron } from 'croner';
/**
 * Loads a module or cron.
 * @param {string} type - The type of the module or cron.
 * @param {BaseCron | BaseModule} execution - The module or cron to load.
 */
export default (type: 'Discord' | 'Telegram' | 'VK', execution: BaseCron | BaseModule) => {
  logger.success(`Загружен ${execution instanceof BaseCron ? `крон` : 'модуль'} ${execution.data.name} (${type})`);

  if (execution instanceof BaseCron) {
    if (execution.data.startOnAppStart) {
      execution.execute();
    }

    new Cron(execution.data.time, { name: execution.data.name }, () => execution.execute());
    return;
  }

  execution.execute();
};

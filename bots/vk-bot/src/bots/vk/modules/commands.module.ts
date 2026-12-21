import { MessageCreateEventVK } from '../events';
import { CommandVKHandler } from '../handlers';
import { MessageContext } from 'vk-io';
import BaseModule from '~/structures/BaseModule';

class CommandsModule extends BaseModule {
  constructor() {
    super({
      data: {
        name: 'CommandsModule',
        description: 'Обработка команд бота'
      }
    });
  }

  override async cmd() {
    MessageCreateEventVK.addCallback(async (context: MessageContext) => {
      CommandVKHandler(context);
    });
  }
}

export default new CommandsModule();

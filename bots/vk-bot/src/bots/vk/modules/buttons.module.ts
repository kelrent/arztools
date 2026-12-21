import { MessageCreateEventVK, MessageEventEventVK } from '../events';
import { ButtonVKHandler } from '../handlers';
import { MessageContext } from 'vk-io';
import { MessageEventContext } from 'vk-io';
import BaseModule from '~/structures/BaseModule';

class ButtonsModule extends BaseModule {
  constructor() {
    super({
      data: {
        name: 'ButtonsModule',
        description: 'Обработка кнопок бота'
      }
    });
  }

  override async cmd() {
    MessageCreateEventVK.addCallback(async (context: MessageContext) => {
      if (context.userdata.button) {
        await ButtonVKHandler(context);
      }
    });

    MessageEventEventVK.addCallback(async (context: MessageEventContext) => {
      if (context.userdata.button) {
        await ButtonVKHandler(context);
      }
    });
  }
}

export default new ButtonsModule();

import eventRegistry from '~/structures/EventRegistry';
import { MessageContext } from 'vk-io';

class MessageCreateEventVK {
  public async addCallback(callback: (ctx: MessageContext) => void) {
    await eventRegistry.registerEvent<'vk'>('vk', 'message_new', callback);
  }
}

export default new MessageCreateEventVK();

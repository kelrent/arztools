import eventRegistry from '~/structures/EventRegistry';
import { MessageContext } from 'vk-io';

class MessageButtonEventVK {
  public async addCallback(callback: (ctx: MessageContext) => void) {
    await eventRegistry.registerEvent<'vk'>('vk', 'message_event', callback);
  }
}

export default new MessageButtonEventVK();

import eventRegistry from '~/structures/EventRegistry';
import { MessageEventContext } from 'vk-io';

class MessageEventEventVK {
  public async addCallback(callback: (ctx: MessageEventContext) => void) {
    await eventRegistry.registerEvent<'vk'>('vk', 'message_event', callback);
  }
}

export default new MessageEventEventVK();

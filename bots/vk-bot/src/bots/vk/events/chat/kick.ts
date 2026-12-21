import eventRegistry from '~/structures/EventRegistry';
import { MessageContext } from 'vk-io';

class ChatKickUserEventVK {
  public async addCallback(callback: (ctx: MessageContext) => void) {
    await eventRegistry.registerEvent<'vk'>('vk', 'chat_kick_user', callback);
  }
}

export default new ChatKickUserEventVK();

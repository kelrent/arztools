import eventRegistry from '~/structures/EventRegistry';
import { MessageContext } from 'vk-io';

class ChatInviteUserByUserEventVK {
  public async addCallback(callback: (ctx: MessageContext) => void) {
    await eventRegistry.registerEvent<'vk'>('vk', 'chat_invite_user', callback);
  }
}

export default new ChatInviteUserByUserEventVK();

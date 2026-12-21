import eventRegistry from '~/structures/EventRegistry';
import { MessageContext } from 'vk-io';

class ChatInviteUserByLinkEventVK {
  public async addCallback(callback: (ctx: MessageContext) => void) {
    await eventRegistry.registerEvent<'vk'>('vk', 'chat_invite_user_by_link', callback);
  }
}

export default new ChatInviteUserByLinkEventVK();

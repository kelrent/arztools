import eventRegistry from '~/structures/EventRegistry';
import { GroupMemberContext } from 'vk-io';

class GroupJoinEventVK {
  public async addCallback(callback: (ctx: GroupMemberContext) => void) {
    await eventRegistry.registerEvent<'vk'>('vk', 'group_join', callback);
  }
}

export default new GroupJoinEventVK();

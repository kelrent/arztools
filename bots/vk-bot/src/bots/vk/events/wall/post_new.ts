import eventRegistry from '~/structures/EventRegistry';
import { WallPostContext } from 'vk-io';

class WallPostNewEventVK {
  public async addCallback(callback: (ctx: WallPostContext) => void) {
    await eventRegistry.registerEvent<'vk'>('vk', 'wall_post_new', callback);
  }
}

export default new WallPostNewEventVK();

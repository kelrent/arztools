import { Events, ThreadChannel } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class ThreadUpdateEvent {
  public async addCallback(callback: (oldThread: ThreadChannel, newThread: ThreadChannel) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.ThreadUpdate, callback);
  }
}

export default new ThreadUpdateEvent();

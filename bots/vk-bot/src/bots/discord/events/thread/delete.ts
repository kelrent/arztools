import { Events, ThreadChannel } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class ThreadDeleteEvent {
  public async addCallback(callback: (thread: ThreadChannel) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.ThreadCreate, callback);
  }
}

export default new ThreadDeleteEvent();

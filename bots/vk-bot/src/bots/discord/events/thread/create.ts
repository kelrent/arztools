import { Events, ThreadChannel } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class ThreadCreateEvent {
  public async addCallback(callback: (thread: ThreadChannel, newlyCreated: boolean) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.ThreadCreate, callback);
  }
}

export default new ThreadCreateEvent();

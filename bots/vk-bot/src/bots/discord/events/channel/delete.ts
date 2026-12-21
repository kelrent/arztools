import { GuildChannel, Events } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class ChannelDeleteEvent {
  public async addCallback(callback: (channel: GuildChannel) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.ChannelDelete, callback);
  }
}

export default new ChannelDeleteEvent();

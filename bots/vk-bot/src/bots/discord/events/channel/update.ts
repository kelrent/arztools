import { GuildChannel, Events } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class ChannelDeleteEvent {
  public async addCallback(callback: (oldChannel: GuildChannel, newChannel: GuildChannel) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.ChannelUpdate, callback);
  }
}

export default new ChannelDeleteEvent();

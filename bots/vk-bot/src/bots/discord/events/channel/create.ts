import { Events, GuildChannel } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class ChannelCreateEvent {
  public async addCallback(callback: (channel: GuildChannel) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.ChannelCreate, callback);
  }
}

export default new ChannelCreateEvent();

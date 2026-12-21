import { Guild, Events } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class GuildUpdateEvent {
  public async addCallback(callback: (oldGuild: Guild, newGuild: Guild) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildUpdate, callback);
  }
}

export default new GuildUpdateEvent();

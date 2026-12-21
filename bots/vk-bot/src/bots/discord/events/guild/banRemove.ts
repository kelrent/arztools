import { GuildBan, Events } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class GuildBanRemoveEvent {
  public async addCallback(callback: (ban: GuildBan) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildBanRemove, callback);
  }
}

export default new GuildBanRemoveEvent();

import { GuildBan, Events } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class GuildBanAddEvent {
  public async addCallback(callback: (ban: GuildBan) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildBanAdd, callback);
  }
}

export default new GuildBanAddEvent();

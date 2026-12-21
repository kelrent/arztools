import { Events, GuildEmoji } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class EmojiUpdateEvent {
  public async addCallback(callback: (oldEmoji: GuildEmoji, newEmoji: GuildEmoji) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildEmojiDelete, callback);
  }
}

export default new EmojiUpdateEvent();

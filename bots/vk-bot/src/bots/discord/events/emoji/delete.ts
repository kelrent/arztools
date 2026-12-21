import { GuildEmoji, Events } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class EmojiCreateEvent {
  public async addCallback(callback: (emoji: GuildEmoji) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildEmojiDelete, callback);
  }
}

export default new EmojiCreateEvent();

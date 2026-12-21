import { Events, GuildEmoji } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class EmojiCreateEvent {
  public async addCallback(callback: (emoji: GuildEmoji) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildEmojiCreate, callback);
  }
}

export default new EmojiCreateEvent();

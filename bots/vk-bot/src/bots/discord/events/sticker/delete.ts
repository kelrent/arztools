import { Events, Sticker } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class StickerDeleteEvent {
  public async addCallback(callback: (sticker: Sticker) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildStickerDelete, callback);
  }
}

export default new StickerDeleteEvent();

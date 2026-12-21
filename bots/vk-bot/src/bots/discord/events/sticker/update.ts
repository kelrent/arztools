import { Events, Sticker } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class StickerUpdateEvent {
  public async addCallback(callback: (oldRole: Sticker, newRole: Sticker) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildStickerUpdate, callback);
  }
}

export default new StickerUpdateEvent();

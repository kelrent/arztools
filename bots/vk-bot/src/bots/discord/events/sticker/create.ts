import { Events, Sticker } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class StickerCreateEvent {
  public async addCallback(callback: (sticker: Sticker) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildStickerCreate, callback);
  }
}

export default new StickerCreateEvent();

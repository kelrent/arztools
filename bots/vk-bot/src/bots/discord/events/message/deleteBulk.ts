import { Collection, Events, GuildTextBasedChannel, Message, Snowflake } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class MessageDeleteBulkEvent {
  public async addCallback(callback: (messages: Collection<Snowflake, Message>, channel: GuildTextBasedChannel) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.MessageBulkDelete, callback);
  }
}

export default new MessageDeleteBulkEvent();

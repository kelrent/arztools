import { Events, MessageReaction, User } from 'discord.js';
import { IBeforeEventsCallback } from 'types';
import eventRegistry from '~/structures/EventRegistry';

class MessageReactionRemoveEvent {
  public async addCallback(callback: (messageReaction: MessageReaction, user: User) => void, callbacks: IBeforeEventsCallback[] = []) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.MessageReactionRemove, callback, [...callbacks]);
  }
}

export default new MessageReactionRemoveEvent();

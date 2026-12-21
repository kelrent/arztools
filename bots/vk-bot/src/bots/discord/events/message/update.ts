import { Events, Message } from 'discord.js';
import { IBeforeEventsCallback } from 'types';
import eventRegistry from '~/structures/EventRegistry';

class MessageUpdateEvent {
  public async addCallback(callback: (oldMessage: Message, newMessage: Message) => void, callbacks: IBeforeEventsCallback[] = []) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.MessageUpdate, callback, [...callbacks]);
  }
}

export default new MessageUpdateEvent();

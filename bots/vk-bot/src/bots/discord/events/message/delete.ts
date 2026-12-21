import { Events, Message } from 'discord.js';
import { IBeforeEventsCallback } from 'types';
import eventRegistry from '~/structures/EventRegistry';

class MessageDeleteEvent {
  public async addCallback(callback: (message: Message) => void, callbacks: IBeforeEventsCallback[] = []) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.MessageDelete, callback, [...callbacks]);
  }
}

export default new MessageDeleteEvent();

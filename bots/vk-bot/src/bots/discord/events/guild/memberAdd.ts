import { GuildMember, Events } from 'discord.js';
import { IBeforeEventsCallback } from 'types';
import eventRegistry from '~/structures/EventRegistry';

class GuildMemberAddEvent {
  public async addCallback(callback: (member: GuildMember) => void, callbacks: IBeforeEventsCallback[] = []) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildMemberAdd, callback, [...callbacks]);
  }
}

export default new GuildMemberAddEvent();

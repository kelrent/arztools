import { Invite, Events } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class InviteDeleteEvent {
  public async addCallback(callback: (invite: Invite) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.InviteDelete, callback);
  }
}

export default new InviteDeleteEvent();

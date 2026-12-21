import { Invite, Events } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class InviteCreateEvent {
  public async addCallback(callback: (invite: Invite) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.InviteCreate, callback);
  }
}

export default new InviteCreateEvent();

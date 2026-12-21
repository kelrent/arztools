import { Events, Role } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class RoleDeleteEvent {
  public async addCallback(callback: (role: Role) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildRoleDelete, callback);
  }
}

export default new RoleDeleteEvent();

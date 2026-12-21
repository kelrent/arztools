import { Events, Role } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class RoleUpdateEvent {
  public async addCallback(callback: (oldRole: Role, newRole: Role) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildRoleUpdate, callback);
  }
}

export default new RoleUpdateEvent();

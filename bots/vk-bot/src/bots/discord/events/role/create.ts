import { Events, Role } from 'discord.js';
import eventRegistry from '~/structures/EventRegistry';

class RoleCreateEvent {
  public async addCallback(callback: (role: Role) => void) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildRoleCreate, callback);
  }
}

export default new RoleCreateEvent();

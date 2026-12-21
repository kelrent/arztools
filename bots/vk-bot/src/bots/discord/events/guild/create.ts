import { Guild, Events } from 'discord.js';
import { IBeforeEventsCallback } from 'types';
import guildService from '~/services/guild.service';
import eventRegistry from '~/structures/EventRegistry';

class GuildCreateEvent {
  public async addCallback(callback: (guild: Guild) => void, callbacks: IBeforeEventsCallback[] = []) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildCreate, callback, [
      {
        name: 'validateGuild',
        callback: async (guild: Guild) => {
          await guildService.initGuilds([{ id: guild.id, name: guild.name }]);

          return true;
        }
      },
      ...callbacks
    ]);
  }
}

export default new GuildCreateEvent();

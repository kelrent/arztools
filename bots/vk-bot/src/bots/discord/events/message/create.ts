import { Events } from 'discord.js';
import { Command, IBeforeEventsCallback } from 'types';
import eventRegistry from '~/structures/EventRegistry';
import * as middlewares from '~/bots/discord/middlewares';
import * as middlewaresCommand from '~/bots/discord/middlewares/commands';

class MessageCreateEvent {
  public async addCallback(callback: (message: Command<'message'>) => void, callbacks: IBeforeEventsCallback[] = []) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.MessageCreate, callback, [
      {
        name: 'middlewaresMain',
        callback: async (message: Command<'message'>) => {
          const middlewaresArray = [middlewares.initializeUserdata, middlewares.validateGuildAndUser];
          for (const middleware of middlewaresArray) {
            const result = await middleware(message);
            if (!result) {
              return false;
            }
          }

          return true;
        }
      },
      {
        name: 'middlewaresCommand',
        callback: async (message: Command<'message'>) => {
          if (message.userdata.executor?.bot) {
            return false;
          }

          const middlewares = [
            middlewaresCommand.parseAndExecuteCommand,
            middlewaresCommand.filterDeveloperCommands,
            middlewaresCommand.filterOnOnlyDMCommand,
            middlewaresCommand.filterOnOnlyGuildCommand,
            middlewaresCommand.filterPermissionsCommand,
            middlewaresCommand.executeArgsCommand
          ];

          for (const middleware of middlewares) {
            const result = await middleware(message);
            if (!result) {
              return false;
            }
          }

          return true;
        }
      },

      ...callbacks
    ]);
  }
}

export default new MessageCreateEvent();

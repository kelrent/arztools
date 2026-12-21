import { BaseInteraction, ButtonInteraction, ChatInputCommandInteraction, Events } from 'discord.js';
import { Command, CommandType, IBeforeEventsCallback } from 'types';
import logger from '~/logger';
import eventRegistry from '~/structures/EventRegistry';
import * as middlewares from '~/bots/discord/middlewares';
import * as middlewaresCommand from '~/bots/discord/middlewares/commands';
import * as middlewaresButton from '~/bots/discord/middlewares/buttons';
import * as middlewaresSelect from '~/bots/discord/middlewares/select-menus';
import * as middlewaresContext from '~/bots/discord/middlewares/context-menu';
import * as middlewaresAutocomplete from '~/bots/discord/middlewares/autocomplete';
import * as middlewaresModals from '~/bots/discord/middlewares/modals';

class InteractionCreateEvent {
  public async addCallback<T extends CommandType>(callback: (interaction: Command<T>) => void, callbacks: IBeforeEventsCallback[] = []) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.InteractionCreate, callback, [
      {
        name: 'logging',
        callback: (interaction: BaseInteraction) => {
          const text = `${interaction.user.tag} (${interaction.user.id})[${interaction.inGuild() ? `${interaction.guildId}|${interaction.channelId}` : `DM`}]`;
          if (interaction.isModalSubmit()) {
            logger.log(`[Modal] ${text} использовал модальное окно "${interaction.customId}"`);
          } else if (interaction.isButton()) {
            logger.log(`[Buttons] ${text} нажал на кнопку "${interaction.customId}"`);
          } else if (interaction.isAutocomplete()) {
            logger.log(`[AutoComplete] ${text} использовал поиск для команды "${interaction.commandName}": ${interaction.options.getFocused()}`);
          } else if (interaction.isAnySelectMenu()) {
            logger.log(`[SelectMenu] ${text} использовал выборочное меню "${interaction.customId}"`);
          } else if (interaction.isChatInputCommand() || interaction.isContextMenuCommand()) {
            logger.log(`[Interaction] ${text} использовал слэш команду "${interaction.commandName}": ${JSON.stringify(interaction.options || '{}', null, 2)}`);
          }

          return true;
        }
      },
      {
        name: 'middlewaresMain',
        callback: async (interaction: Command<'interaction'>) => {
          const middlewaresArray = [middlewares.initializeUserdata, middlewares.validateGuildAndUser];
          for (const middleware of middlewaresArray) {
            const result = await middleware(interaction);
            if (!result) {
              return false;
            }
          }

          return true;
        }
      },
      {
        name: 'middlewaresCommand',
        callback: async (interaction: Command<'interaction'>) => {
          if (interaction instanceof ChatInputCommandInteraction) {
            const middlewares = [
              middlewaresCommand.parseAndExecuteCommand,
              middlewaresCommand.filterDeveloperCommands,
              middlewaresCommand.filterOnOnlyDMCommand,
              middlewaresCommand.filterOnOnlyGuildCommand,
              middlewaresCommand.filterPermissionsCommand,
              middlewaresCommand.executeArgsCommand
            ];

            for (const middleware of middlewares) {
              const result = await middleware(interaction);
              if (!result) {
                return false;
              }
            }

            return true;
          }

          return true;
        }
      },
      {
        name: 'middlewaresButtons',
        callback: async (interaction: Command<'interaction'>) => {
          if (!(interaction instanceof ButtonInteraction)) {
            return true;
          }

          const middlewares = [
            middlewaresButton.parseAndExecuteButton,
            middlewaresButton.filterDeveloperButton,
            middlewaresButton.filterOnOnlyDMButton,
            middlewaresButton.filterOnOnlyGuildButton,
            middlewaresButton.filterPermissionsButton
          ];

          for (const middleware of middlewares) {
            const result = await middleware(interaction);
            if (!result) {
              return false;
            }
          }

          return true;
        }
      },
      {
        name: 'middlewaresSelect',
        callback: async (interaction: Command<'interaction'>) => {
          if (!('isAnySelectMenu' in interaction)) {
            return true;
          }

          if (!interaction.isAnySelectMenu()) {
            return true;
          }

          const middlewares = [
            middlewaresSelect.parseAndExecuteSelect,
            middlewaresSelect.filterDeveloperSelect,
            middlewaresSelect.filterOnOnlyDMSelect,
            middlewaresSelect.filterOnOnlyGuildSelect,
            middlewaresSelect.filterPermissionsSelect
          ];

          for (const middleware of middlewares) {
            const result = await middleware(interaction);
            if (!result) {
              return false;
            }
          }

          return true;
        }
      },
      {
        name: 'middlewaresContextMenu',
        callback: async (interaction: Command<'interaction'>) => {
          if (!('isContextMenuCommand' in interaction)) {
            return true;
          }

          if (!interaction.isContextMenuCommand()) {
            return true;
          }

          const middlewares = [
            middlewaresContext.parseAndExecuteContext,
            middlewaresContext.filterDeveloperContext,
            middlewaresContext.filterOnOnlyDMContext,
            middlewaresContext.filterOnOnlyGuildContext,
            middlewaresContext.filterPermissionsContext
          ];

          for (const middleware of middlewares) {
            const result = await middleware(interaction);
            if (!result) {
              return false;
            }
          }

          return true;
        }
      },
      {
        name: 'middlewaresModals',
        callback: async (interaction: Command<'interaction'>) => {
          if (!('isModalSubmit' in interaction)) {
            return true;
          }

          if (!interaction.isModalSubmit()) {
            return true;
          }

          const middlewares = [
            middlewaresModals.parseAndExecuteModal,
            middlewaresModals.filterDeveloperModal,
            middlewaresModals.filterOnOnlyDMModal,
            middlewaresModals.filterOnOnlyGuildModal,
            middlewaresModals.filterPermissionsModal
          ];

          for (const middleware of middlewares) {
            const result = await middleware(interaction);
            if (!result) {
              return false;
            }
          }

          return true;
        }
      },
      {
        name: 'middlewaresAutocomplete',
        callback: async (interaction: Command<'interaction'>) => {
          if (!('isAutocomplete' in interaction)) {
            return true;
          }

          if (!interaction.isAutocomplete()) {
            return true;
          }

          const middlewares = [
            middlewaresAutocomplete.parseAndExecuteAutocomplete,
            middlewaresAutocomplete.filterDeveloperAutocomplete,
            middlewaresAutocomplete.filterOnOnlyDMAutocomplete,
            middlewaresAutocomplete.filterOnOnlyGuildAutocomplete
          ];

          for (const middleware of middlewares) {
            const result = await middleware(interaction);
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

export default new InteractionCreateEvent();

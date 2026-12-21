import { ApplicationCommand, ApplicationCommandOptionData, ApplicationCommandType } from 'discord.js';
import { INormalizedOption, AnyAPIOption } from '~/types';
import logger from '~/logger';
import ClientDiscord from '~/structures/ClientDiscord';
import BaseDiscordCommands from '~/structures/BaseDiscordCommands';
import BaseContextMenus from '~/structures/BaseContextMenus';

export default class CommandsLoading {
  private bot: ClientDiscord;
  private readonly commands: (BaseDiscordCommands | BaseContextMenus)[];

  constructor(bot: ClientDiscord, commands: (BaseDiscordCommands | BaseContextMenus)[]) {
    this.bot = bot;
    this.commands = commands;
  }

  public async init() {
    logger.start(`Получена информация о ${this.commands.length} командах. Начинается загрузка`);
    await Promise.all(
      this.commands.map(async (cmd, _, commands) => {
        const isDuplicate = commands.some((c) => c !== cmd && c.data.name === cmd.data.name && c.data.toJSON().type === cmd.data.toJSON().type);

        if (isDuplicate) {
          return;
        }

        await this.loadCommands(cmd, cmd instanceof BaseDiscordCommands ? 'slash' : 'context');
      })
    );

    this.bot.updateStatusCommands(true);
    logger.success(`Загрузка команд Discord успешно завершена! Загружено ${this.bot.getInteractions('command').size + this.bot.getInteractions('contextMenus').size} команд`);
  }

  private async loadCommands(command: BaseDiscordCommands | BaseContextMenus, type: 'slash' | 'context') {
    const commandInfo = command.data.toJSON();
    if (!commandInfo) {
      logger.warn(`Информация о команде не определена для ${JSON.stringify(command)}`);
      return;
    }

    command.settings.aliases.map((alias) => this.bot.setAliases(alias, commandInfo.name));
    if (type === 'slash' && command instanceof BaseDiscordCommands && !command.settings.showInSlashCommands) {
      this.bot.addInteraction('command', command, commandInfo.name);
      return logger.success(`Команда "${commandInfo.name}" была загружена в кеш клиента. (Не отображается в слеш-командах)`);
    }

    if (command.settings.isGlobalCommand) {
      await this.loadCommandGlobal(command);
    } else {
      await this.loadCommandGuild(command);
    }
  }

  private async loadCommandGlobal(command: BaseDiscordCommands | BaseContextMenus) {
    const commandInfo = command.data.toJSON();
    if (!commandInfo) {
      logger.warn(`Информация о команде не определена для ${JSON.stringify(command)}`);
      return;
    }

    const existingCommand = this.bot.application?.commands.cache.find((c) => c.name === commandInfo.name);
    if (!existingCommand) {
      try {
        this.bot.addInteraction(command instanceof BaseDiscordCommands ? 'command' : 'contextMenus', command, commandInfo.name);

        await this.bot.application?.commands.create({ ...commandInfo } as any);
        logger.success(`Команда "${commandInfo.name}" была создана глобально`);
      } catch (error) {
        logger.error(`Не удалось создать глобальную команду ${commandInfo.name} ${'isDMCommand' in command.settings && command.settings.isDMCommand ? ` (в ЛС)` : ''}`, error);
      }
    } else {
      await this.updateCommand(existingCommand, command);
      this.bot.addInteraction(command instanceof BaseDiscordCommands ? 'command' : 'contextMenus', command, commandInfo.name);
    }
  }

  private async loadCommandGuild(command: BaseDiscordCommands | BaseContextMenus) {
    const commandInfo = command.data.toJSON();
    const guilds = await this.getGuilds(command.settings?.guilds || []);
    if (!commandInfo) {
      logger.warn(`Информация о команде не определена для ${JSON.stringify(command)}`);
      return;
    }

    this.bot.addInteraction(command instanceof BaseDiscordCommands ? 'command' : 'contextMenus', command, commandInfo.name);
    for (const guildId of guilds) {
      const guild = this.bot.guilds.cache.get(guildId);
      if (!guild && process.env.NODE_ENV !== 'development') {
        logger.warn(`Гильдия с ID ${guildId} не найдена для команды "${commandInfo.name}"`);
        continue;
      }

      const commandGuild = guild?.commands.cache.find((c) => c.name === commandInfo.name);
      if (commandGuild) {
        await this.updateCommand(commandGuild, command);
      } else {
        try {
          await guild?.commands.create({
            ...commandInfo
          } as any);
        } catch (err) {
          logger.error(`Не удалось создать команду "${commandInfo.name}" в гильдии ${guild?.name} (${guild?.id})`, err);
        }
      }
    }
  }

  private async getGuilds(value: Promise<string[]> | string[] | (() => Promise<string[]>) | (() => string[])): Promise<string[]> {
    const guilds: Set<string> = new Set();

    const addNonEmptyIds = (ids: string[]) => {
      ids.forEach((id) => {
        if (id) guilds.add(id);
      });
    };

    if (value instanceof Promise) {
      const guildsId: string[] = await value;
      addNonEmptyIds(guildsId);
    } else if (typeof value === 'function') {
      const guildsId: string[] = await value();
      addNonEmptyIds(guildsId);
    } else {
      addNonEmptyIds(value);
    }

    if (process.env.NODE_ENV === 'development') {
      guilds.add('800090657925496863');
    }

    return Array.from(guilds);
  }

  private async updateCommand(oldCommand: ApplicationCommand, newCommand: BaseDiscordCommands | BaseContextMenus) {
    const results = await Promise.all([
      this.updatePermissions(oldCommand, newCommand),
      this.updateNameLocalization(oldCommand, newCommand),
      this.updateDescriptionLocalizations(oldCommand, newCommand),
      this.updateDescription(oldCommand, newCommand),
      this.updateArguments(oldCommand, newCommand),
      this.updateContexts(oldCommand, newCommand)
    ]);

    const anySuccessful = results.some((result) => result === true);
    if (anySuccessful) {
      logger.success(`Команда "${oldCommand.name}" была успешно обновлена`);
    }
  }

  private async updatePermissions(oldCommand: ApplicationCommand, newCommand: BaseDiscordCommands | BaseContextMenus) {
    const commandInfo = newCommand.data.toJSON();
    if (!commandInfo) {
      return false;
    }

    if (commandInfo.type === ApplicationCommandType.ChatInput) {
      if (oldCommand.defaultMemberPermissions?.toJSON() !== commandInfo.default_member_permissions) {
        try {
          const permissionsToSet = commandInfo.default_member_permissions ? BigInt(commandInfo.default_member_permissions) : BigInt(0);

          await oldCommand.setDefaultMemberPermissions(permissionsToSet);
          logger.success(`Разрешения для команды "${oldCommand.name}" были обновлены`);
          return true;
        } catch (error) {
          logger.error(`Не удалось обновить разрешения для команды "${oldCommand.name}"`, error);
          return false;
        }
      }
    }

    return false;
  }

  private async updateDescriptionLocalizations(oldCommand: ApplicationCommand, newCommand: BaseDiscordCommands | BaseContextMenus) {
    const commandInfo = newCommand.data.toJSON();
    if (!commandInfo) {
      return false;
    }

    const oldDescriptions = JSON.stringify(oldCommand.descriptionLocalizations || {});
    const newDescriptions = JSON.stringify(commandInfo.description_localizations || {});
    if (oldDescriptions !== newDescriptions) {
      try {
        await oldCommand.setDescriptionLocalizations(commandInfo.description_localizations || {});
        logger.success(`Локализация описания для команды "${oldCommand.name}" была успешно обновлена`);
        return true;
      } catch (error) {
        logger.error(`Не удалось обновить локализацию описания для команды "${oldCommand.name}"`, error);
        return false;
      }
    }

    return false;
  }

  private normalizeOption(option: AnyAPIOption): INormalizedOption {
    const normalizedOption: INormalizedOption = {
      name: option.name,
      description: 'description' in option ? option.description : undefined,
      nameLocalizations: 'name_localizations' in option ? option.name_localizations : undefined,
      descriptionLocalizations: 'description_localizations' in option ? option.description_localizations : undefined,

      type: +option.type,

      required: 'required' in option ? option.required : undefined,

      channelTypes: 'channel_types' in option ? option.channel_types : undefined,

      choices:
        'choices' in option && option.choices
          ? option.choices.map((c) => ({
            name: c.name,
            value: c.value
          }))
          : undefined,

      autocomplete: 'autocomplete' in option ? option.autocomplete : undefined,

      minValue: 'min_value' in option ? option.min_value : undefined,
      maxValue: 'max_value' in option ? option.max_value : undefined,

      minLength: 'min_length' in option ? option.min_length : undefined,
      maxLength: 'max_length' in option ? option.max_length : undefined,

      options: 'options' in option && option.options ? option.options.map((o) => this.normalizeOption(o)) : undefined
    };

    Object.keys(normalizedOption).forEach((key) => {
      const value = normalizedOption[key as keyof INormalizedOption];
      if (value === undefined || (Array.isArray(value) && value.length === 0)) {
        delete normalizedOption[key as keyof INormalizedOption];
      }
    });

    return normalizedOption;
  }

  private async updateArguments(oldCommand: ApplicationCommand, newCommand: BaseDiscordCommands | BaseContextMenus) {
    const commandInfo = newCommand.data.toJSON();
    if (!commandInfo) {
      return false;
    }

    if (commandInfo.type !== ApplicationCommandType.ChatInput) {
      return false;
    }

    const argsCommand = oldCommand.options.map((el) => this.normalizeOption(el));
    const argsNewCommand = commandInfo.options?.map((el) => this.normalizeOption(el));
    if (JSON.stringify(argsCommand) !== JSON.stringify(argsNewCommand)) {
      try {
        await oldCommand.setOptions(commandInfo.options as ApplicationCommandOptionData[]);
        logger.success(`Аргументы для команды "${oldCommand.name}" были успешно обновлены`);
        return true;
      } catch (error) {
        logger.error(`Не удалось обновить аргументы для команды "${oldCommand.name}"`, error);
        return false;
      }
    }

    return false;
  }

  private async updateDescription(oldCommand: ApplicationCommand, newCommand: BaseDiscordCommands | BaseContextMenus) {
    const commandInfo = newCommand.data.toJSON();
    if (!commandInfo) {
      return false;
    }

    if (commandInfo.type !== ApplicationCommandType.ChatInput) {
      return false;
    }

    if (oldCommand.description !== commandInfo.description) {
      try {
        await oldCommand.setDescription(commandInfo.description);
        logger.success(`Локализация описания для команды "${oldCommand.name}" была успешно обновлена`);
        return true;
      } catch (error) {
        logger.error(`Не удалось обновить локализацию описания для команды "${oldCommand.name}"`, error);
        return false;
      }
    }

    return false;
  }

  private async updateNameLocalization(oldCommand: ApplicationCommand, newCommand: BaseDiscordCommands | BaseContextMenus) {
    const commandInfo = newCommand.data.toJSON();
    if (!commandInfo) {
      return false;
    }

    const oldName = JSON.stringify(oldCommand.nameLocalizations || {});
    const newName = JSON.stringify(commandInfo.name_localizations || {});
    if (oldName !== newName) {
      try {
        await oldCommand.setNameLocalizations(commandInfo.name_localizations || {});
        logger.success(`Локализация имени для команды "${oldCommand.name}" была успешно обновлена`);
        return true;
      } catch (error) {
        logger.error(`Не удалось обновить локализацию имени для команды "${oldCommand.name}"`, error);
        return false;
      }
    }

    return false;
  }

  private async updateContexts(oldCommand: ApplicationCommand, newCommand: BaseDiscordCommands | BaseContextMenus) {
    const commandInfo = newCommand.data.toJSON();
    if (!commandInfo) {
      return false;
    }

    const oldContext = oldCommand.contexts?.sort((a, b) => a - b) ?? [];
    const newContext = 'contexts' in commandInfo ? (commandInfo.contexts?.sort((a, b) => a - b) ?? []) : [];

    if (JSON.stringify(oldContext) !== JSON.stringify(newContext)) {
      try {
        await oldCommand.edit({
          contexts: newContext
        });
        logger.success(`Контексты для команды "${oldCommand.name}" были успешно обновлены`);
        return true;
      } catch (error) {
        logger.error(`Не удалось обновить контексты для команды "${oldCommand.name}"`, error);
        return false;
      }
    }

    return false;
  }
}

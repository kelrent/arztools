import { Client, Collection, GatewayIntentBits, Partials } from 'discord.js';
import { IConfigDiscord, IPathDiscord } from '~/types';
import { readdirSync } from 'fs';
import guildService from '~/services/guild.service';
import logger from '~/logger';
import BaseAutoComplete from '~/structures/BaseAutoComplete';
import BaseDiscordButtons from '~/structures/BaseDiscordButtons';
import BaseDiscordCommands from '~/structures/BaseDiscordCommands';
import BaseContextMenus from '~/structures/BaseContextMenus';
import BaseSelectMenus from '~/structures/BaseSelectMenus';
import BaseModals from '~/structures/BaseModals';
import BaseModule from '~/structures/BaseModule';
import CommandsLoading from '~/structures/CommandsLoading';
import BaseCron from '~/structures/BaseCron';
import eventRegistry from '~/structures/EventRegistry';
import loadFiles from '~/helpers/loadFiles';
import loadedInfo from '~/helpers/loadedInfo';
import getOrCreatePath from '~/helpers/getOrCreatePath';

type InteractionClassMap = {
  autocomplete: BaseAutoComplete;
  buttons: BaseDiscordButtons;
  command: BaseDiscordCommands;
  contextMenus: BaseContextMenus;
  modals: BaseModals;
  selectMenus: BaseSelectMenus;
  modules: BaseModule;
  crons: BaseCron;
};

// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
type AbstractConstructor<T> = Function & { prototype: T };

const interactionClassConstructors: {
  [K in keyof InteractionClassMap]: AbstractConstructor<InteractionClassMap[K]>;
} = {
  autocomplete: BaseAutoComplete,
  buttons: BaseDiscordButtons,
  command: BaseDiscordCommands,
  contextMenus: BaseContextMenus,
  modals: BaseModals,
  selectMenus: BaseSelectMenus,
  modules: BaseModule,
  crons: BaseCron
};

class ClientDiscord extends Client {
  #tokenConfig: string;
  private readonly paths: IConfigDiscord['path'];
  public isLoadCommands: boolean = false;
  private readonly interactions: {
    [K in keyof InteractionClassMap]: Collection<string, InteractionClassMap[K]>;
  };
  private readonly modules: Collection<string, BaseModule>;
  private readonly aliases: Collection<string, string>;
  private readonly developers: string[];
  private readonly evalChannels: string[];

  constructor(config: IConfigDiscord) {
    super({
      intents: [
        GatewayIntentBits['Guilds'],
        GatewayIntentBits['GuildMembers'],
        GatewayIntentBits['GuildModeration'],
        GatewayIntentBits['GuildExpressions'],
        GatewayIntentBits['GuildIntegrations'],
        GatewayIntentBits['GuildWebhooks'],
        GatewayIntentBits['GuildInvites'],
        GatewayIntentBits['GuildVoiceStates'],
        GatewayIntentBits['GuildPresences'],
        GatewayIntentBits['GuildMessages'],
        GatewayIntentBits['GuildMessageReactions'],
        GatewayIntentBits['GuildMessageTyping'],
        GatewayIntentBits['DirectMessages'],
        GatewayIntentBits['DirectMessageReactions'],
        GatewayIntentBits['DirectMessageTyping'],
        GatewayIntentBits['MessageContent'],
        GatewayIntentBits['GuildScheduledEvents'],
        GatewayIntentBits['AutoModerationConfiguration'],
        GatewayIntentBits['AutoModerationExecution'],
        GatewayIntentBits['GuildMessagePolls'],
        GatewayIntentBits['DirectMessagePolls']
      ],
      partials: [Partials['Channel'], Partials['GuildMember'], Partials['GuildScheduledEvent'], Partials['Message'], Partials['Reaction'], Partials['ThreadMember'], Partials['User']],
      presence: config.presence
    });

    this.developers = config.developers;
    this.evalChannels = config.evalChannels;
    this.paths = config.path;
    this.modules = new Collection();
    this.aliases = new Collection();
    this.interactions = {
      autocomplete: new Collection(),
      buttons: new Collection(),
      command: new Collection(),
      contextMenus: new Collection(),
      modals: new Collection(),
      selectMenus: new Collection(),
      modules: new Collection(),
      crons: new Collection()
    };
    this.#tokenConfig = config.token;
  }

  public getPath<T extends keyof IConfigDiscord['path'], K extends keyof IPathDiscord | undefined = undefined>(
    name: T,
    subPath?: K
  ): K extends keyof IPathDiscord ? IPathDiscord[K] : IConfigDiscord['path'][T] {
    const path = this.paths[name];

    if (subPath && typeof path === 'object') {
      return path[subPath as keyof IPathDiscord] as K extends keyof IPathDiscord ? IPathDiscord[K] : IConfigDiscord['path'][T];
    }

    return path as K extends keyof IPathDiscord ? IPathDiscord[K] : IConfigDiscord['path'][T];
  }

  public setAliases(alias: string, name: string) {
    return this.aliases.set(alias, name);
  }

  public getAliases(alias: string) {
    return this.aliases.get(alias);
  }

  public getEvalChannels() {
    return this.evalChannels;
  }

  public isDeveloper(id: string) {
    if (process.env.NODE_ENV === 'development') {
      return true;
    }

    return this.developers.includes(id);
  }

  public getModules() {
    return this.modules;
  }

  public getInteraction<T extends keyof InteractionClassMap>(type: T, name: string) {
    return this.interactions[type].get(name);
  }

  public getInteractions<T extends keyof InteractionClassMap>(type: T) {
    return this.interactions[type];
  }

  public addInteraction<T extends keyof InteractionClassMap>(type: T, command: InteractionClassMap[T], name: string) {
    const collection = this.interactions[type];
    const ExpectedConstructor = interactionClassConstructors[type];

    if (!(command instanceof ExpectedConstructor)) {
      throw new Error(`[Discord] Invalid command type for ${type}. ` + `Expected ${ExpectedConstructor.name}, got ${command.constructor.name}.`);
    }

    if (collection) {
      collection.set(name, command);
    } else {
      logger.warn(`Коллекция для типа ${type} не существует.`);
    }
  }

  public async resetCommands() {
    await this.application?.commands.set([]);
    for (const [, guild] of this.guilds.cache) {
      await guild.commands.set([]);
    }
    logger.success('Сброс команд Discord');
  }

  public async start() {
    logger.start('Запуск клиента Discord...');
    try {
      await this.login(this.#tokenConfig);
      await this.guilds.fetch();
      await this.application?.commands.fetch();

      const guilds = this.guilds.cache;
      const fetchMembersPromises = guilds.map(async (guild) => {
        await guild.members.fetch();
        logger.info(`Получены члены для ${guild.name} (${guild.id}), всего: ${guild.memberCount}`);
      });

      await Promise.all([...fetchMembersPromises, guildService.initGuilds(guilds.map((guild) => ({ id: guild.id, name: guild.name || 'Unknown Guild' }))), this.loadInteraction()]);

      await eventRegistry.initEventsDiscord(this);

      logger.success(`Клиент Discord запущен от имени ${this.user?.tag}. ` + `Гильдии: ${guilds.size}, Пользователи: ${this.users.cache.size}`);
    } catch (error) {
      logger.error('Ошибка при запуске бота:', error);
      throw error;
    }
  }

  private async loadInteraction() {
    const commandsPath = getOrCreatePath(this.getPath('interaction', 'command'));
    const contextMenusPath = getOrCreatePath(this.getPath('interaction', 'contextMenus'));
    const selectMenusPath = getOrCreatePath(this.getPath('interaction', 'selectMenus'));
    const modalsPath = getOrCreatePath(this.getPath('interaction', 'modals'));
    const buttonsPath = getOrCreatePath(this.getPath('interaction', 'buttons'));
    const autocompletePath = getOrCreatePath(this.getPath('interaction', 'autocomplete'));
    const modulesPath = getOrCreatePath(this.getPath('modules'));
    const cronsPath = getOrCreatePath(this.getPath('crons'));

    const commandDirs = readdirSync(commandsPath, { withFileTypes: true });
    const contextMenuDirs = readdirSync(contextMenusPath, { withFileTypes: true });
    const selectMenusDirs = readdirSync(selectMenusPath, { withFileTypes: true });
    const modalsDirs = readdirSync(modalsPath, { withFileTypes: true });
    const buttonsDirs = readdirSync(buttonsPath, { withFileTypes: true });
    const autocompleteDirs = readdirSync(autocompletePath, { withFileTypes: true });
    const modulesDirs = readdirSync(modulesPath, { withFileTypes: true });
    const cronsDirs = readdirSync(cronsPath, { withFileTypes: true });
    const interactions: {
      command: Array<BaseDiscordCommands>;
      contextMenus: Array<BaseContextMenus>;
      selectMenus: Array<BaseSelectMenus>;
      modals: Array<BaseModals>;
      buttons: Array<BaseDiscordButtons>;
      autocomplete: Array<BaseAutoComplete>;
      modules: Array<BaseModule>;
      crons: Array<BaseCron>;
    } = {
      command: await loadFiles<BaseDiscordCommands>(commandsPath, commandDirs),
      contextMenus: await loadFiles<BaseContextMenus>(contextMenusPath, contextMenuDirs),
      selectMenus: await loadFiles<BaseSelectMenus>(selectMenusPath, selectMenusDirs),
      modals: await loadFiles<BaseModals>(modalsPath, modalsDirs),
      buttons: await loadFiles<BaseDiscordButtons>(buttonsPath, buttonsDirs),
      autocomplete: await loadFiles<BaseAutoComplete>(autocompletePath, autocompleteDirs),
      modules: await loadFiles<BaseModule>(modulesPath, modulesDirs),
      crons: await loadFiles<BaseCron>(cronsPath, cronsDirs)
    };

    const commandLoading = new CommandsLoading(this, [...interactions.command, ...interactions.contextMenus]);

    Object.entries(interactions).forEach(([key, value]) => {
      const seen = new Set<string>();

      value.forEach((interaction) => {
        const name = interaction instanceof BaseAutoComplete ? `${interaction.data.name}-${interaction.data.focusedOptionName}` : interaction.data.name;

        const uniqueKey = `${key}:${name}`;

        if (seen.has(uniqueKey)) {
          logger.warn(`Обнаружено дублирование взаимодействия ${key}: ${name}`);
          return;
        }

        seen.add(uniqueKey);
        this.addInteraction(key as keyof InteractionClassMap, interaction, name);
      });
    });

    await Promise.all([commandLoading.init(), ...interactions.modules.map((module) => loadedInfo('Discord', module)), ...interactions.crons.map((cron) => loadedInfo('Discord', cron))]);
  }

  public updateStatusCommands(value: boolean) {
    return (this.isLoadCommands = value);
  }

  public getDevelopers() {
    return this.developers;
  }
}

export default ClientDiscord;

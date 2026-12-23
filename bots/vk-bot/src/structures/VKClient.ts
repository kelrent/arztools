import { getRandomId, MessageContext, MessageEventContext, VK } from 'vk-io';
import { QuestionManager } from 'vk-io-question';
import { Collection } from 'discord.js';
import { IConfigVK, IListDeveloper } from '~/types';
import { readdirSync, existsSync } from 'fs';
import { Cron } from 'croner';
import { Composer } from 'middleware-io';
import { VK_USERBOT_TOKEN, VK_GROUP_TOKEN, MAIN_GROUP_ID, VK_CHAT_LOGS } from '~/envs';
import logger from '~/logger';
import path from 'path';

// Structures
import BaseCron from '~/structures/BaseCron';
import BaseModule from '~/structures/BaseModule';
import BaseCommand from '~/structures/BaseCommand';
import BaseButton from '~/structures/BaseButton';
import EventRegistry from '~/structures/EventRegistry';

// Middlewares
import * as middlewaresCommand from '~/bots/vk/middlewares/commands';
import * as middlewaresButton from '~/bots/vk/middlewares/buttons';
import * as middlewaresCallback from '~/bots/vk/middlewares/callbacks';
import * as middlewares from '~/bots/vk/middlewares';

// Services
import conferenceService from '~/services/conference.service';

const local = process.env.ZENO_LOCAL === '1';
// These modules require external logs, a mailbox or other messengers.
const externalCommands = new Set([
  'tg.ts', 'maketester.ts', 'checkonlines.ts', 'getip.ts', 'iplog.ts', 'logsdump.ts',
  'initgmail.ts', 'techsheets.ts', 'techemail.ts', 'kicktech.ts', 'findcode.ts'
]);
const externalButtons = new Set(['getip.ts', 'requestaccept.ts', 'getOnline.ts', 'giveaccept.ts']);

class VKClient {
  private initialized: boolean = false;

  public readonly developers: IListDeveloper;

  private readonly paths: {
    commands: string;
    modules: string;
    buttons: string;
    crons: string;
  };

  private readonly commands: Collection<string, BaseCommand> = new Collection();
  private readonly commandsAliases: Collection<string, string> = new Collection();
  private commandsInitialized: boolean = false;

  private readonly buttons: Collection<string, BaseButton> = new Collection();
  private buttonsInitialized: boolean = false;

  private readonly modules: Collection<string, BaseModule> = new Collection();
  private modulesInitialized: boolean = false;

  private readonly crons: Collection<string, BaseCron> = new Collection();
  private cronsInitialized: boolean = false;

  public client: VK = new VK({ token: VK_GROUP_TOKEN });
  public userBot: VK = local ? this.client : new VK({ token: VK_USERBOT_TOKEN });

  public questionManager = new QuestionManager();
  public cachedLogsUsers = new Set<number>();

  private onlineUpdater: NodeJS.Timeout | undefined;

  constructor(config: IConfigVK) {
    if (!config.developers || !config.paths) {
      throw new Error('Неверная конфигурация клиента');
    }

    Object.values(config.paths).forEach(path => {
      if (!existsSync(path)) {
        throw new Error(`Директория ${path} не существует`);
      }
    });

    this.developers = config.developers;
    this.paths = config.paths;
  }

  public getAllPaths() {
    return this.paths;
  }

  public getPath(type: keyof typeof this.paths) {
    return this.paths[type];
  }

  public isDeveloper(id: number) {
    if (!local && process.env.NODE_ENV === 'development') {
      return true;
    }

    return !!this.developers[id];
  }

  private async loadCommands() {
    logger.start('Инициализация команд..');

    this.commands.clear();
    this.commandsAliases.clear();
    this.commandsInitialized = false;

    const commandsDir = this.getPath('commands');
    const categoriesList = readdirSync(commandsDir);
    const baseDir = commandsDir.replace('./src', '..');
    let errorsCount = 0;

    for (const category of categoriesList) {
      const commandsList = readdirSync(path.join(commandsDir, category)).filter((file) => file.endsWith('.ts'));
      for (const item of commandsList) {
        if (local && externalCommands.has(item)) continue;
        try {
          const modulePath = path.join(baseDir, category, item).replace(/\\/g, '/');
          const commandModule: { default?: BaseCommand } = local && category === 'Admins' && ['check.ts','online.ts','week.ts'].includes(item)
            ? { default: new (await import('../localOnline')).default(item.slice(0, -3)) }
            : await import(modulePath);
          if (!commandModule.default) {
            throw new Error("Модуль не содержит default-экспорта");
          }

          this.addCommand(commandModule.default);
          logger.debug(`Загружена команда '${category}/${item}'`);
        } catch (error: any) {
          logger.error(`Не удалось инициализировать команду '${category}/${item}':`, error);
          errorsCount++;
        }
      }
    }

    this.commandsInitialized = true;
    logger.success(`Завершена инициализация команд. Количество: ${this.commands.size}, ошибок: ${errorsCount}`);
  }

  public addCommand(data: BaseCommand) {
    const commandName = data.data.name;
    if (this.commands.has(commandName)) {
      throw new Error("Команда с таким именем уже существует");
    }

    for (const alias of data.settings.aliases) {
      const anotherCmd = this.getCommandNameByAlias(alias);
      if (anotherCmd) {
        throw new Error(`Другая команда (${anotherCmd}) уже имеет такое название в качестве алиаса`);
      }
    }

    this.commands.set(commandName, data);
    if (data.settings.aliases) {
      for (const alias of data.settings.aliases) {
        this.addCommandAlias(commandName, alias);
      }
    }
  }

  public deleteCommand(nameOrAlias: string) {
    const commandName = this.getCommandNameByAlias(nameOrAlias);
    if (commandName) {
      this.deleteAllCommandAliaces(commandName);
      this.commands.delete(commandName);
    } else {
      this.deleteAllCommandAliaces(nameOrAlias);
      this.commands.delete(nameOrAlias);
    }
  }

  public getAllCommands() {
    return this.commands;
  }

  public getCommand(nameOrAlias: string) {
    const commandName = this.getCommandNameByAlias(nameOrAlias);
    if (commandName) {
      return this.commands.get(commandName) ?? null;
    } else {
      return this.commands.get(nameOrAlias) ?? null;
    }
  }

  public isCommandsInitalized() {
    return this.commandsInitialized;
  }

  public setCommandsStatus(status: boolean) {
    this.commandsInitialized = status;
  }

  public addCommandAlias(commandName: string, alias: string) {
    if (this.commands.has(commandName)) {
      this.commandsAliases.set(alias, commandName);
    }
  }

  public getCommandNameByAlias(alias: string) {
    return this.commandsAliases.get(alias) ?? null;
  }

  public getAllAliases() {
    return this.commandsAliases;
  }

  public deleteAllCommandAliaces(commandName: string) {
    for (const [alias, value] of this.commandsAliases.entries()) {
      if (value === commandName) {
        this.commandsAliases.delete(alias);
      }
    }
  }

  public logCommand(context: MessageContext) {
    const { senderId } = context;
    const { cmdName, args, vkName, adminUser, techUser } = context.userdata;

    const adminAccess = adminUser?.access ?? 0;
    const techAccess = techUser?.access ?? 0;
    const server = adminUser?.server ?? techUser?.server ?? 'N/D';
    const argsStr = args.length > 0 ? ` ${args.join(' ')}` : '';

    logger.log(`/${cmdName}${argsStr} | ${vkName} (id${senderId}) | A-${adminAccess} T-${techAccess} | Server: ${server}`);
  }

  public async reloadCommand(nameOrAlias: string) {
    const commandName = this.getCommandNameByAlias(nameOrAlias) || nameOrAlias;
    const existingCommand = this.getCommand(commandName);
    if (!existingCommand) {
      logger.warn(`Команда '${nameOrAlias}' не найдена для перезагрузки`);
      return false;
    }

    const commandsDir = this.getPath('commands');
    const categoriesList = readdirSync(commandsDir);
    const baseDir = commandsDir.replace('./src', '..');

    for (const category of categoriesList) {
      const commandsList = readdirSync(path.join(commandsDir, category)).filter((file) => file.endsWith('.ts'));
      for (const item of commandsList) {
        if (local && externalCommands.has(item)) continue;
        try {
          const modulePath = (path.join(baseDir, category, item) + `?t=${Date.now()}`).replace(/\\/g, '/');
          const commandModule: { default?: BaseCommand } = local && category === 'Admins' && ['check.ts','online.ts','week.ts'].includes(item)
            ? { default: new (await import('../localOnline')).default(item.slice(0, -3)) }
            : await import(modulePath);
          if (!commandModule.default) {
            continue;
          }

          const cmdName = commandModule.default.data.name;
          const cmdAliases = commandModule.default.settings.aliases;
          if (cmdName === commandName || cmdAliases.includes(nameOrAlias)) {
            this.deleteCommand(commandName);
            this.addCommand(commandModule.default);
            logger.success(`Команда '${commandName}' успешно перезагружена`);
            return true;
          }
        } catch (err) {
          logger.error(`Не удалось перезагрузить команду '${category}/${item}':`, err);
        }
      }
    }

    logger.warn(`Файл команды '${commandName}' не найден`);
    return false;
  }

  private async loadButtons() {
    logger.start('Инициализация кнопок..');

    this.buttons.clear();
    this.buttonsInitialized = false;

    const buttonsDir = this.getPath('buttons');
    const categoriesList = readdirSync(buttonsDir);
    const baseDir = buttonsDir.replace('./src', '..');
    let errorsCount = 0;

    for (const category of categoriesList) {
      const buttonsList = readdirSync(path.join(buttonsDir, category)).filter((file) => file.endsWith('.ts'));
      for (const item of buttonsList) {
        if (local && externalButtons.has(item)) continue;
        try {
          const modulePath = path.join(baseDir, category, item).replace(/\\/g, '/');
          const buttonModule: { default?: BaseButton } = await import(modulePath);
          if (!buttonModule.default) {
            throw new Error("Модуль не содержит default-экспорта");
          }

          this.addButton(buttonModule.default);
          logger.debug(`Загружена кнопка '${category}/${item}'`);
        } catch (error: any) {
          logger.error(`Не удалось инициализировать команду '${category}/${item}':`, error);
          errorsCount++;
        }
      }
    }

    this.buttonsInitialized = true;
    logger.success(`Завершена инициализация кнопок. Количество: ${this.buttons.size}, ошибок: ${errorsCount}`);
  }

  public addButton(data: BaseButton) {
    const buttonName = data.data.name;
    if (this.buttons.has(buttonName)) {
      throw new Error("Кнопка с таким именем уже существует");
    }

    this.buttons.set(buttonName, data);
  }

  public deleteButton(buttonName: string) {
    this.buttons.delete(buttonName);
  }

  public getAllButtons() {
    return this.buttons;
  }

  public getButton(buttonName: string) {
    return this.buttons.get(buttonName) ?? null;
  }

  public isButtonsInitalized() {
    return this.buttonsInitialized;
  }

  public setButtonsStatus(status: boolean) {
    this.buttonsInitialized = status;
  }

  public logButton(context: MessageContext | MessageEventContext) {
    const { buttonName, vkName, adminUser, techUser } = context.userdata;
    const senderId = context instanceof MessageContext ? context.senderId : context.userId;
    const payload = context instanceof MessageContext ? context.messagePayload : context.eventPayload;

    const adminAccess = adminUser?.access ?? 0;
    const techAccess = techUser?.access ?? 0;
    const server = adminUser?.server ?? techUser?.server ?? 'N/D';

    logger.log(`${buttonName} | ${vkName} (id${senderId}) | A-${adminAccess} T-${techAccess} | Server: ${server} | Payload: ${JSON.stringify(payload)}`);
  }

  public async reloadButton(buttonName: string) {
    const existingButton = this.getButton(buttonName);
    if (!existingButton) {
      logger.warn(`Кнопка '${buttonName}' не найдена для перезагрузки`);
      return false;
    }

    const buttonsDir = this.getPath('buttons');
    const categoriesList = readdirSync(buttonsDir);
    const baseDir = buttonsDir.replace('./src', '..');

    for (const category of categoriesList) {
      const buttonsList = readdirSync(path.join(buttonsDir, category)).filter((file) => file.endsWith('.ts'));
      for (const item of buttonsList) {
        if (local && externalButtons.has(item)) continue;
        try {
          const modulePath = (path.join(baseDir, category, item) + `?t=${Date.now()}`).replace(/\\/g, '/');
          const buttonModule: { default?: BaseButton } = await import(modulePath);
          if (!buttonModule.default) {
            continue;
          }

          const btnName = buttonModule.default.data.name;
          if (btnName === buttonName) {
            this.deleteButton(buttonName);
            this.addButton(buttonModule.default);
            logger.success(`Кнопка '${buttonName}' успешно перезагружена`);
            return true;
          }
        } catch (err) {
          logger.error(`Не удалось перезагрузить кнопку '${category}/${item}':`, err);
        }
      }
    }

    logger.warn(`Файл кнопки '${buttonName}' не найден`);
    return false;
  }

  private async loadModules() {
    logger.start('Инициализация модулей..');

    this.modules.clear();
    this.modulesInitialized = false;

    const modulesDir = this.getPath('modules');
    const baseDir = modulesDir.replace('./src', '..');
    let errorsCount = 0;

    const modulesList = readdirSync(modulesDir).filter((file) => file.endsWith('.ts'));
    for (const item of modulesList) {
      if (local && !['commands.module.ts', 'buttons.module.ts'].includes(item)) continue;
      try {
        const modulePath = path.join(baseDir, item).replace(/\\/g, '/');
        const moduleModule: { default?: BaseModule } = await import(modulePath);
        if (!moduleModule.default) {
          throw new Error("Модуль не содержит default-экспорта");
        }

        this.addModuleAndExecute(moduleModule.default);
        logger.debug(`Инициализирован и запущен модуль '${item}'`);
      } catch (error: any) {
        logger.error(`Не удалось инициализировать модуль '${item}':`, error);
        errorsCount++;
      }
    }

    this.modulesInitialized = true;
    logger.success(`Завершена инициализация модулей. Количество: ${this.modules.size}, ошибок: ${errorsCount}`);
  }

  public addModuleAndExecute(data: BaseModule) {
    const moduleName = data.data.name;
    if (this.modules.has(moduleName)) {
      throw new Error("Модуль с таким именем уже существует");
    }

    this.modules.set(moduleName, data);
    data.execute();
  }

  public deleteModule(moduleName: string) {
    this.modules.delete(moduleName);
  }

  public getAllModules() {
    return this.modules;
  }

  public getModule(moduleName: string) {
    return this.modules.get(moduleName) ?? null;
  }

  public isModulesInitalized() {
    return this.modulesInitialized;
  }

  public setModulesStatus(status: boolean) {
    this.modulesInitialized = status;
  }

  private async loadCrons() {
    logger.start('Инициализация кронов..');

    this.crons.clear();
    this.cronsInitialized = false;

    const cronsDir = this.getPath('crons');
    const baseDir = cronsDir.replace('./src', '..');
    let errorsCount = 0;

    const cronsList = readdirSync(cronsDir).filter((file) => file.endsWith('.ts'));
    for (const item of cronsList) {
      try {
        const modulePath = path.join(baseDir, item).replace(/\\/g, '/');
        const cronModule: { default?: BaseCron } = await import(modulePath);
        if (!cronModule.default) {
          throw new Error("Модуль не содержит default-экспорта");
        }

        this.addCronAndExecute(cronModule.default);
        logger.debug(`Инициализирован крон '${item}'`);
      } catch (error: any) {
        logger.error(`Не удалось инициализировать крон '${item}':`, error);
        errorsCount++;
      }
    }

    this.cronsInitialized = true;
    logger.success(`Завершена инициализация кронов. Количество: ${this.crons.size}, ошибок: ${errorsCount}`);
  }

  public addCronAndExecute(data: BaseCron) {
    const cronName = data.data.name;
    if (this.crons.has(cronName)) {
      throw new Error("Крон с таким именем уже существует");
    }

    this.crons.set(cronName, data);

    if (data.data.startOnAppStart) {
      data.execute();
    }

    new Cron(data.data.time, { name: cronName }, () => data.execute());
  }

  public deleteCron(cronName: string) {
    this.crons.delete(cronName);
  }

  public getAllCrons() {
    return this.crons;
  }

  public getCron(cronName: string) {
    return this.crons.get(cronName) ?? null;
  }

  public isCronsInitalized() {
    return this.cronsInitialized;
  }

  public setCronsStatus(status: boolean) {
    this.cronsInitialized = status;
  }

  // TODO: Это точно должно находится тут?
  public async snackbar(ctx: MessageEventContext, text: string) {
    return await ctx.answer({ type: 'show_snackbar', text: text });
  }

  public get Middlewares() {
    const commandsMiddlewares = Composer.builder()
      .use(middlewaresCommand.parseAndExecuteCommand)
      .use(middlewaresCommand.filterDisabledCommand)
      .use(middlewaresCommand.filterOnOnlyChatCommand)
      .use(middlewaresCommand.filterOnOnlyDMCommand)
      .use(middlewaresCommand.executeArgsCommand)
      .use(middlewares.getVkName)
      .use(middlewares.getBotUser)
      .use(middlewares.getAuthUser)
      .use(middlewares.getTechUser)
      .use(middlewares.getToolsUser)
      .use(middlewares.getAdminsUser)
      .use(local ? async (_ctx, next) => next() : middlewares.getLeadersUser)
      .use(middlewaresCommand.filterDeveloperCommand)
      .use(middlewaresCommand.filterAccessCommand)
      .use(middlewaresCommand.filterInSettingsCommand)
      .compose();

    const buttonsMiddlewares = Composer.builder()
      .use(middlewaresButton.parseAndExecuteButton)
      .use(middlewaresButton.filterDisabledButton)
      .use(middlewaresButton.filterOnOnlyCreateUserButton)
      .use(middlewares.getVkName)
      .use(middlewares.getBotUser)
      .use(middlewares.getAuthUser)
      .use(middlewares.getToolsUser)
      .use(middlewares.getTechUser)
      .use(middlewares.getAdminsUser)
      .use(local ? async (_ctx, next) => next() : middlewares.getLeadersUser)
      .use(middlewaresButton.filterDeveloperButton)
      .use(middlewaresButton.filterAccessButton)
      .use(middlewaresButton.filterInSettingsButton)
      .compose();

    const callbacksMiddlewares = Composer.builder()
      .use(middlewares.initializeUserdata)
      .use(middlewaresCallback.parseAndExecuteCallback)
      .use(middlewaresCallback.filterDisabledCallback)
      .use(middlewaresCallback.filterOnOnlyCreateUserCallback)
      .use(middlewares.getVkName)
      .use(middlewares.getBotUser)
      .use(middlewares.getAuthUser)
      .use(middlewares.getTechUser)
      .use(middlewares.getToolsUser)
      .use(middlewares.getAdminsUser)
      .use(local ? async (_ctx, next) => next() : middlewares.getLeadersUser)
      .use(middlewaresCallback.filterDeveloperCallback)
      .use(middlewaresCallback.filterAccessCallback)
      .use(middlewaresCallback.filterInSettingsCallback)
      .compose();

    return { commandsMiddlewares, buttonsMiddlewares, callbacksMiddlewares };
  }

  public async start() {
    if (this.initialized) {
      logger.error("Бот VK уже инициализирован, используйте метод restart() для перезапуска");
      return;
    }

    logger.start('Инициализация бота VK..');

    const mw = this.Middlewares;

    this.client.updates.use(this.questionManager.middleware);
    this.client.updates.on('message_event', mw.callbacksMiddlewares);
    this.client.updates.on('message_new', [
      middlewares.autoReadMessage,
      middlewares.sanitizeFilterIncomingMessage,
      middlewares.initializeUserdata,
      async (ctx, next) => {
        if (!ctx.hasMessagePayload) {
          return mw.commandsMiddlewares(ctx, next);
        } else {
          if (ctx.messagePayload['cfbuttonname']) {
            return mw.commandsMiddlewares(ctx, next);
          }

          return mw.buttonsMiddlewares(ctx, next);
        }
      }
    ]);

    // TODO: Как насчёт предзагрузки userdata?
    // this.client.updates.on('typing', (context) => {
    //   logger.log(context);
    // });

    await this.loadCommands();
    await this.loadButtons();
    await this.loadModules();
    if (local) {
      await EventRegistry.initEventsVK(this.client);
      await this.client.updates.start();
      this.initialized = true;
      logger.success('Zeno Tools VK готов');
      return;
    }
    await this.loadCrons();

    this.userBot.updates.on('message_new', async (ctx) => {
      if (!ctx.text) {
        return;
      }

      if (ctx.senderId === MAIN_GROUP_ID && ctx.messagePayload && ctx.isChat) {
        const chat_id = Number(ctx.messagePayload.cfreg_chat_id);
        if (chat_id !== 0) {
          const conference = await conferenceService.getConference(chat_id);
          if (conference) {
            const user_chat_id = ctx.peerId - 2_000_000_000;
            await conferenceService.updateUIDById(conference.id, user_chat_id);
          }
        }

        return;
      }

      if (!ctx.text.startsWith('+')) {
        return;
      }

      const command = ctx.text.trim().slice(1);
      switch (command) {
        case 'ping': {
          await ctx.reply('🤖 Pong!');
          break;
        }
        case 'getcf': {
          await ctx.reply(`Peer ID: ${ctx.peerId}`);
          break;
        }
      }
    });

    await EventRegistry.initEventsVK(this.client);
    await this.client.updates.start();
    await this.userBot.updates.start();

    this.onlineUpdater = setInterval(async () => {
      await this.userBot.api.account.setOnline({ voip: 1 }).catch((err) => {
        logger.warn('Не удалось обновить статус онлайна юзербота:', err);
      });
    }, 30000);

    this.initialized = true;
    logger.success('Бот VK готов к работе!');

    if (!local && process.env.NODE_ENV === 'development') {
      this.client.api.messages.send({
        peer_id: VK_CHAT_LOGS,
        random_id: getRandomId(),
        message: "🍾🍻🥳 Бот готов к работе! 💥🥂🎉"
      });
    }
  }

  public async stop() {
    if (!this.initialized) {
      logger.error('Бот VK ещё не был инициализирован, невозможно выполнить метод stop()');
      return;
    }

    this.cachedLogsUsers.clear();

    if (this.onlineUpdater) {
      clearInterval(this.onlineUpdater);
      this.onlineUpdater = undefined;
    }

    await Promise.allSettled([
      this.client.updates.stop(),
      ...(!local ? [this.userBot.updates.stop()] : [])
    ]);

    this.initialized = false;
    logger.info('Бот VK завершил свою работу!');
  }

  public async restart() {
    if (!this.initialized) {
      logger.error("Бот VK ещё не был инициализирован, невозможно выполнить метод restart()");
      return;
    }

    await this.stop();
    await this.start();
  }
}

export default VKClient;

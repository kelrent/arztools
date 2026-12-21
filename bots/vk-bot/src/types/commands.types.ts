import { MessageContext, MessageEventContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import BaseButton from '~/structures/BaseButton';
import BaseDiscordCommands from '~/structures/BaseDiscordCommands';
import BaseContextMenus from '~/structures/BaseContextMenus';
import BaseDiscordButtons from '~/structures/BaseDiscordButtons';
import BaseAutoComplete from '~/structures/BaseAutoComplete';
import BaseSelectMenus from '~/structures/BaseSelectMenus';
import BaseModals from '~/structures/BaseModals';
import {
  Attachment,
  AnySelectMenuInteraction,
  APIApplicationCommandBasicOption,
  APIApplicationCommandChannelOption,
  APIApplicationCommandIntegerOption,
  APIApplicationCommandNumberOption,
  APIApplicationCommandStringOption,
  APIApplicationCommandSubcommandGroupOption,
  APIApplicationCommandSubcommandOption,
  APIInteractionDataResolvedChannelBase,
  ApplicationCommandOption,
  ApplicationCommandOptionType,
  AutocompleteInteraction,
  ButtonInteraction,
  CategoryChannel,
  ChannelType,
  CommandInteractionOption,
  ContextMenuCommandBuilder,
  ContextMenuCommandInteraction,
  ForumChannel,
  GuildMember,
  MediaChannel,
  Message,
  ModalSubmitInteraction,
  NewsChannel,
  PermissionFlagsBits,
  PrivateThreadChannel,
  PublicThreadChannel,
  Role,
  SlashCommandBuilder,
  SlashCommandOptionsOnlyBuilder,
  SlashCommandSubcommandsOnlyBuilder,
  StageChannel,
  TextChannel,
  User,
  VoiceChannel,
  ChatInputCommandInteraction,
  Channel
} from 'discord.js';
import { TechAdmin } from './tech.types';

export type BuilderCommand = SlashCommandBuilder | SlashCommandOptionsOnlyBuilder | SlashCommandSubcommandsOnlyBuilder;

export interface ISettingsButton {
  /** Тип кнопки: text (обычная) или callback */
  type: 'text' | 'callback';
  /** Только для разработчиков */
  devOnly: boolean;
  /** Категория кнопки */
  category: string;
  /** Кнопку может нажимать только её создатель */
  isOnlyUserCreateButton?: boolean;
  /** Задержка на повторное использование */
  cooldown: number;
  /** Состояние работы */
  disabled: boolean;
  /**
   * Минимальный доступ:
   * - **`tools`** - Уровень админки (от `1` до `8`)
   * - **`admins`** - Уровень доступа (от `0` до `8`)
   * - **`auth`** - Уровень доступа (`0` или `1`, где `1` = только для разработчиков)
   * - **`moderation`** - Доступ модератора ИЛИ доступ ADMINS (от `1` до `8`). Если указать `0`, то будет доступно только модераторам
   * - **`tech`** - Доступ тех. администратора (от `0` до `9`)
   * - **`leaders`** - Доступ лидерского сайта [TODO]
   * - **`none`** - Не указывается (по умолчанию `0`)
   */
  access: number;
  /**
   * Тип доступа:
   * - **`tools`** - Есть хотя бы один аккаунт в скрипте Arizona Tools
   * - **`admins`** - Есть аккаунт на сайте Arizona Admins
   * - **`auth`** - Есть аккаунт в Arizona Auth
   * - **`tech`** - Есть аккаунт в Arizona Tech
   * - **`moderation`** - Модератор чата ИЛИ администратор с указанным доступом
   * - **`leaders`** - Есть аккаунт в Arizona Leaders
   * - **`none`** - Пропуск проверки на доступы
   */
  typeAccess: AccessTypes;
  /** Специальный доступ к кнопке, несмотря на настройки `access` */
  specialAccess?: SpecialAccess;
  /** Кнопка связанная с логами/шиной. Пока не выполнится, другие такие кнопки использовать нельзя (в том числе и эту) */
  logsCommand?: boolean;
}

export interface IConstructorParamsCommand {
  /** Дополнительное действие после использования команды */
  beforeExecute: TBeforeExecuteFunction[];
  /** Предустановки команды */
  settings: ISettingsCommand;
  /** Информация о команде */
  data: ICommandInfoVK;
}

export interface IConstructorParamsButton {
  /** Дополнительное действие после использования кнопки */
  beforeExecute: TBeforeExecuteFunction[];
  /** Предустановки кнопки */
  settings: ISettingsButton;
  /** Информация о кнопке */
  data: ICommandInfoVK;
}

export interface IConstructorParams {
  /** Дополнительное действие после использования команды */
  beforeExecute: TBeforeExecuteFunction[];
  /** Предустановки команды */
  settings: ISettingsCommand;
  /** Информация о команде */
  data: ICommandInfoVK;
  /** Тип кнопки: text (обычная) или callback */
  type?: 'text' | 'callback';
}

export interface IBuilderModals {
  name: string;
  category: string;
}

export interface IBaseModalsParams {
  beforeExecute: TBeforeExecuteFunction[];
  settings: ISettingsDiscordCommand;
  data: IBuilderModals;
}

export interface ICommandInfoVK {
  /** Название команды без префикса */
  name: string;
  /** Краткое описание команды */
  description: string;
  /** Название кнопки */
  buttonName?: string;
}

export type TBeforeExecuteFunction<T extends CommandType = CommandType> = (
  this: BaseCommand | BaseButton | BaseDiscordCommands | BaseContextMenus | BaseDiscordButtons | BaseAutoComplete | BaseSelectMenus | BaseModals,
  ctx: MessageContext | MessageEventContext | Command<T>
) => boolean;

export type AccessTypes = 'tools' | 'admins' | 'auth' | 'moderation' | 'tech' | 'leaders' | 'none';

export interface SpecialAccess {
  /** Список VK ID пользователей */
  users?: number[];
  /** Доступ для тех. администрации */
  tech?: TechAdmin;
}

export interface ISettingsCommand {
  /** ID чатов, в которых должна работать команда/кнопка (если пусто, то во всех) */
  chatsId: number[] | (() => Promise<number[]>) | (() => number[]);
  /** Алиасы (синонимы) команды */
  aliases: string[];
  /** Команду могут использовать только разработчики */
  devOnly: boolean;
  /** Категория команды */
  category: string;
  /** Можно ли команду использовать в ЛС с ботом */
  canUseInDirect: boolean;
  /** Можно ли команду использовать в беседах */
  canUseInChats: boolean;
  /** Кнопку может нажимать только её создатель */
  isOnlyUserCreateButton?: boolean;
  /** Задержка на повторное использование */
  cooldown: number;
  /** Состояние работы */
  disabled: boolean;
  /**
   * Минимальный доступ:
   * - **`tools`** - Уровень админки (от `1` до `8`)
   * - **`admins`** - Уровень доступа (от `0` до `8`)
   * - **`auth`** - Уровень доступа (`0` или `1`, где `1` = только для разработчиков)
   * - **`moderation`** - Доступ модератора ИЛИ доступ ADMINS (от `1` до `8`). Если указать `0`, то будет доступно только модераторам
   * - **`tech`** - Доступ тех. администратора (от `0` до `9`)
   * - **`leaders`** - Доступ лидерского сайта [TODO]
   * - **`none`** - Не указывается (по умолчанию `0`)
   */
  access: number;
  /**
   * Тип доступа:
   * - **`tools`** - Есть хотя бы один аккаунт в скрипте Arizona Tools
   * - **`admins`** - Есть аккаунт на сайте Arizona Admins
   * - **`auth`** - Есть аккаунт в Arizona Auth
   * - **`tech`** - Есть аккаунт в Arizona Tech
   * - **`moderation`** - Модератор чата ИЛИ администратор с указанным доступом
   * - **`leaders`** - Есть аккаунт в Arizona Leaders
   * - **`none`** - Пропуск проверки на доступы
   */
  typeAccess: AccessTypes;
  /** Специальный доступ к команде, несмотря на настройки `access` */
  specialAccess?: SpecialAccess;
  /** Команда связанная с логами/шиной. Пока не выполнится, другие такие команды использовать нельзя (в том числе и эту) */
  logsCommand?: boolean;
}

export type TResolveArgs = {
  [key: string]: string;
};

export type TTimes = {
  embed: string;
};
export type TDuration = {
  timeDuration: number;
  timeStringEmbed: string;
};
export type TTimeUnit = {
  duration: (value: number) => number;
  times: (value: number) => TTimes;
  stringVariants: string[];
};

export type TTimeUnits = {
  week: TTimeUnit;
  hour: TTimeUnit;
  month: TTimeUnit;
  year: TTimeUnit;
  minutes: TTimeUnit;
  days: TTimeUnit;
  second: TTimeUnit;
};

export interface ICommandLocal {
  name: string;
  description: string;

  [key: string]: string;
}

export interface ICommandList {
  [key: string]: ICommandLocal;
}

export interface IResources {
  [key: string]: string | string[] | ICommandList;
}

export interface ICronData {
  name: string;
  description: string;
  time: string;
  startOnAppStart: boolean;
}

export interface VKKeyboard {
  buttons: Array<
    Array<{
      action: {
        type: string;
        label: string;
        payload: {
          cfbuttonname?: string;
          command?: string;
          kbname?: string;
        };
      };
      color: string;
    }>
  >;
}

export interface IBuilderCommand {
  name: string;
  description: string;
}

export interface IBuilderAutoComplete extends IBuilderCommand {
  focusedOptionName: string;
}

export interface IBaseParams<T> {
  beforeExecute: TBeforeExecuteFunction[];
  settings: ISettingsDiscordCommand;
  data: T;
}

export interface IBaseDiscordButtonsParams {
  beforeExecute: TBeforeExecuteFunction[];
  settings: ISettingsDiscordCommand;
  data: IBuilderCommand;
}

export interface IBaseAutoCompleteParams {
  beforeExecute: TBeforeExecuteFunction[];
  settings: ISettingsDiscordCommand;
  data: IBuilderAutoComplete;
}

export interface IBaseSelectMenusParams {
  beforeExecute: TBeforeExecuteFunction[];
  settings: ISettingsDiscordCommand;
  data: IBuilderCommand;
}

export interface IBaseContextMenusParams {
  beforeExecute: TBeforeExecuteFunction[];
  settings: ISettingsDiscordCommand;
  data: ContextMenuCommandBuilder;
}

export interface ISettingsDiscordCommand {
  guilds: string[] | (() => Promise<string[]>) | (() => string[]);
  aliases: string[];
  devOnly: boolean;
  category: string;
  isGlobalCommand: boolean;
  showInSlashCommands: boolean;
  isOnlyDM: boolean;
  isOnlyGuilds: boolean;
  isOnlySlash: boolean;
  isDisabled: boolean;
  hasAdminRights: boolean;
  hasModerRights: boolean;
  requiredClientPermissions: (keyof typeof PermissionFlagsBits)[];
  requiredUserPermissions: (keyof typeof PermissionFlagsBits)[];
  cooldown: number;
  isDeferReply: boolean;
  isEphemeral: boolean;
}

export interface INormalizedOption {
  name: string;
  description?: string;
  nameLocalizations?: Record<string, string | null> | undefined | null;
  descriptionLocalizations?: Record<string, string | null> | undefined | null;
  autocomplete?: boolean;
  type: number;
  required?: boolean;
  channelTypes?: ChannelType[] | undefined;
  choices?: { name: string; value: string | number }[] | undefined;
  minValue?: number | undefined;
  minLength?: number | undefined;
  maxValue?: number | undefined;
  maxLength?: number | undefined;
  options?: INormalizedOption[];
}

export type AnyAPIOption =
  | APIApplicationCommandSubcommandOption
  | APIApplicationCommandSubcommandGroupOption
  | APIApplicationCommandChannelOption
  | APIApplicationCommandStringOption
  | APIApplicationCommandIntegerOption
  | APIApplicationCommandNumberOption
  | APIApplicationCommandBasicOption
  | (ApplicationCommandOption & { nameLocalized?: string; descriptionLocalized?: string });

export interface MiddlewaresInfo {
  executor: User | null;
  args: string[] | readonly CommandInteractionOption[] | undefined;
  cmd: BaseDiscordCommands | undefined;
  button: BaseDiscordButtons | undefined;
  selectmenu: BaseSelectMenus | undefined;
  autocomplete: BaseAutoComplete | undefined;
  contextMenu: BaseContextMenus | undefined;
  modals: BaseModals | undefined;
  cmdName: string | undefined;
  sign: string | undefined;
  config: any;
}

export type DiscordMiddlewares = {
  isInteraction: boolean;
  userdata: Partial<MiddlewaresInfo>;
};

export type CommandType = 'message' | 'slash' | 'anyCommand' | 'context' | 'button' | 'autocomplete' | 'select' | 'modal' | 'interaction';

export type BaseCommandMap = {
  message: Message;
  slash: ChatInputCommandInteraction & DiscordMiddlewares;
  anyCommand: (Message | ChatInputCommandInteraction) & DiscordMiddlewares;
  context: ContextMenuCommandInteraction & DiscordMiddlewares;
  button: ButtonInteraction & DiscordMiddlewares;
  autocomplete: AutocompleteInteraction & DiscordMiddlewares;
  select: AnySelectMenuInteraction & DiscordMiddlewares;
  modal: ModalSubmitInteraction & DiscordMiddlewares;
  interaction: (ContextMenuCommandInteraction | ButtonInteraction | AnySelectMenuInteraction | ModalSubmitInteraction) & DiscordMiddlewares;
};

export type Command<T extends CommandType> = BaseCommandMap[T] & DiscordMiddlewares;

export interface IModuleData {
  name: string;
  description: string;
}

export type TValueArgs =
  | string
  | number
  | boolean
  | Role
  | User
  | GuildMember
  | Channel
  | TextChannel
  | VoiceChannel
  | CategoryChannel
  | NewsChannel
  | StageChannel
  | MediaChannel
  | PublicThreadChannel
  | PrivateThreadChannel
  | Attachment
  | ForumChannel
  | APIInteractionDataResolvedChannelBase<any>
  | TDuration
  | undefined
  | null;

export type TResolveValues = {
  [key in ApplicationCommandOptionType]?: (optionName: string) => TValueArgs;
};

export const editcfTypes: { [key: string]: string } = {
  admin: 'Беседа для администрации',
  helper: 'Беседа для хелперов',
  chief: 'Беседа для руководства',
  tech: 'Беседа для администрации тех. раздела',
  zapros: 'Возможность отправлять и получать ответы из /tech',
  zaproswo: 'Возможность отправлять /tech без получения ответов',
  techitog: 'Дополнительное логирование ответов из /tech',
  develop: 'Техническая беседа (для разработчиков)',
  kick: 'Авто-кик при снятии с админки',
  addhelp: 'Авто-добавление хелперов [1-2]',
  addadm: 'Авто-добавление администрации [3+]',
  inactive: 'Получение и принятие форм выдачи неактивов',
  accept: 'Получение и принятие форм выдачи аццептов',
  reg: 'Получение логов регистраций на сайте',
  admform: 'Получение заполненных анкет будущих админов (/padm)',
  badm: 'Беседа для будущих администраторов',
  sayhello: 'Приветствовать при входе в беседу',
  readonly: 'Авто-выдача мута при входе в беседу'
};

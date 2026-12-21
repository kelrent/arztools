import { KeyboardBuilder } from 'vk-io';
import { Window } from 'happy-dom';
import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { ExplicitContentLevels, Locations, VerificationLevels } from '~/types';
import authService from '~/services/auth.service';

export const WELCOME_MESSAGE = {
  message: [
    '👋 Приветствую! Я бот проекта Arizona Tools',
    'Этот чат создан не для общения, здесь я могу только выполнять ваши команды',
    '',
    'Чтобы узнать список доступных команд, введите /help'
  ].join('\n'),
  keyboard: new KeyboardBuilder().textButton({
    label: 'Связаться с разработчиками',
    payload: { command: 'contact' },
    color: 'primary'
  })
};

export const LINKS_PROJECTS = {
  arizona: 'https://pc.az-ins.com/resource/scripts/tools/arizona/version.json',
  mobile: 'https://pc.az-ins.com/resource/scripts/tools/arizona_mobile/version.json',
  rodina: 'https://pc.az-ins.com/resource/scripts/tools/rodina/version.json',
  five: 'https://pc.az-ins.com/resource/scripts/tools/five/version.json'
};

export const LINKS = {
  website: 'https://arztools.tech',
  discordServer: 'https://arztools.tech/links/ds',
  telegramChannel: 'https://arztools.tech/links/tg',
  authTechTools: 'https://auth.arztools.tech',
  authTechAdmin: 'https://admin.arztools.tech',
  authTechLeader: 'https://lead.arztools.tech',
  chatGeneral: 'https://vk.me/join/AJQ1d5h6KCPQas3l7U88CyKt',
  chatAdminsArizona: 'https://vk.me/join/AJQ1dzX6PSmJDQhKLw3xP_HH',
  chatAdminsRodina: 'https://vk.me/join/AJQ1d2VA7ilHHCl9OvxaCAUW'
};

interface IServer {
  name: string;
  shortName: string;
}

type IListServer = Record<number, IServer>;

export const getServers = async (): Promise<IListServer> => {
  const servers = await authService.getServerFormat();
  return Object.fromEntries(servers.map((s) => [s.number, { name: `${s.project} ${s.name}`, shortName: s.name }]));
};

export const getServerInfo = async (server: number): Promise<IServer | null> => {
  const s = await authService.getServerById(server);
  return s ? { name: `${s.project} ${s.name}`, shortName: s.name } : null;
};

export const LINK_PATTERNS = [/(?:https?:\/\/)?(?:www\.)?[-0-9A-Za-zА-Яа-яЁё_.]+\.[A-Za-zА-Яа-яЁё]{2,5}/gi, /[-0-9A-Za-z_]+\.[-0-9A-Za-z_]+\.[A-Za-z]{2,5}/gi, /[-0-9A-Za-z_.]+\.[A-Za-z]{2,5}/gi];

export const FRACTION = [
  'Отсутствует',
  'Полиция Лос-Сантоса',
  'Областная полиция',
  'FBI',
  'Полиция Сан-Фиерро',
  'Больница Лос-Сантоса',
  'Правительство Лос-Сантоса',
  'Тюрьма Строгого Режима',
  'Больница Сан-Фиерро',
  'Центр лицензирования',
  'Радиостудия Лос-Сантоса',
  'Grove Street',
  'Los Santos Vagos',
  'East Side Ballas',
  'Varrios Los Aztecas',
  'The Rifa',
  'Russian Mafia',
  'Yakuza',
  'La Cosa Nostra',
  'Warlock MC',
  'Армия Лос-Сантоса',
  'Центральный Банк',
  'Больница Лас-Вентураса',
  'Полиция Лас-Вентураса',
  'Радиостудия Лас-Вентураса',
  'Night Wolves',
  'Радиостудия Сан-Фиерро',
  'Армия Сан-Фиерро',
  'Темное Братство',
  'Страховая компания',
  'Tierra Robada Bikers',
  'Больница Jefferson',
  'Пожарный департамент'
];

export const VIP_LEVEL: { [key in number]: string } = {
  0: 'Отсутствует',
  1: 'BRONZE',
  2: 'GOLD',
  3: 'PLATINUM',
  4: 'DIAMOND',
  5: 'TITAN',
  6: 'PREMIUM'
};

export interface IServerDefault {
  connected: boolean;
  accept_nick: null | string;
  vk: {
    commands: { [command: string]: { access: number; enable: boolean } };
  };
  access: { [key: number]: string };
}

export const SERVER_SETTINGS: IServerDefault = {
  connected: false,
  accept_nick: null,
  vk: {
    commands: {}
  },
  access: {
    0: 'Игрок',
    1: 'Рядовой Администратор',
    2: 'Следящий за организацией',
    3: 'Заместитель ГС / Гл. Следящий',
    4: 'Следящий за Хелперами / Технический Администратор',
    5: 'Куратор',
    6: 'Главная Администрация',
    111: 'Команда Разработки'
  }
};

export const DAY_IN_MS_CONSTANT = 86400000;

export const windowFromHTML = (html: string) => {
  const window = new Window();
  window.document.body.innerHTML = html;
  return window;
};

export const getCountServers = async (): Promise<number> => {
  return authService.getServerFormat().then((result) => {
    const filteredServers = result.filter((el) => ![0, 500, 666, 2000].includes(el.number));

    return filteredServers.length;
  });
};

export const COLORS = {
  Main: 0xffebb2,
  Error: 0xe72929,
  Success: 0xa3ffd6,
  Info: 0x6962ad,
  Log: 0x41c9e2
};

export const PERMISSIONS: { [key in keyof typeof PermissionFlagsBits]: string } = {
  ManageEmojisAndStickers: 'Управление стикерами и эмодзи',
  UseExternalApps: 'Использовать публичные приложения',
  CreateInstantInvite: 'Создавать приглашения',
  KickMembers: 'Кикать участников',
  BanMembers: 'Банить участников',
  Administrator: 'Администратор',
  ManageChannels: 'Управление каналами',
  ManageGuild: 'Управление сервером',
  AddReactions: 'Добавлять реакции',
  ViewAuditLog: 'Просмотр журнала аудита',

  PrioritySpeaker: 'Приоритетный голос',
  Stream: 'Демонстрировать экран',
  ViewChannel: 'Читать сообщения',
  SendMessages: 'Отправлять сообщения',
  SendTTSMessages: 'Отправлять TTS-сообщения',
  SendMessagesInThreads: 'Отправлять сообщения в ветках',
  ManageMessages: 'Управление сообщениями',
  EmbedLinks: 'Встраивать ссылки',
  AttachFiles: 'Прикреплять файлы',
  ReadMessageHistory: 'Читать историю сообщений',
  MentionEveryone: 'Упомянуть всех',
  UseExternalEmojis: 'Использовать внешние эмодзи',
  UseExternalStickers: 'Использовать стикеры с других серверов',
  ViewGuildInsights: 'Смотреть статистику сервера',

  Connect: 'Подключаться в голосовые',
  Speak: 'Говорить в голосовых',
  MuteMembers: 'Отключать микрофон',
  DeafenMembers: 'Отключать звук',
  MoveMembers: 'Перемещать участников',
  UseVAD: 'Режим рации',

  ChangeNickname: 'Изменить ник',
  ManageNicknames: 'Управление никнеймами',
  ManageRoles: 'Управление ролями',
  ManageWebhooks: 'Управление вебхуками',
  ManageGuildExpressions: 'Управление средствами выражения эмоций',
  ManageEvents: 'Управление ивентами',
  ManageThreads: 'Управление ветками',

  UseApplicationCommands: 'Использовать слеш-команды',
  RequestToSpeak: 'Попросить выступить',
  CreatePublicThreads: 'Создавать публичные ветки',
  CreatePrivateThreads: 'Создавать приватные ветки',
  UseEmbeddedActivities: 'Начинать встроенные активности',
  ModerateMembers: 'Модерировать участников',
  ViewCreatorMonetizationAnalytics: 'Смотреть статистику подписок на роли',
  CreateGuildExpressions: '',
  CreateEvents: 'Создание ивентов',
  UseSoundboard: 'Использовать звуковую панель',
  UseExternalSounds: 'Использовать внешние звуки',
  SendVoiceMessages: 'Отправлять голосовые сообщения',
  SendPolls: 'Создавать опросы',
  PinMessages: 'Закреплять сообщения'
};

export const BITS_PERMISSIONS: { [key in keyof typeof PermissionFlagsBits]?: bigint } = {
  CreateInstantInvite: 1n << 0n,
  KickMembers: 1n << 1n,
  BanMembers: 1n << 2n,
  Administrator: 1n << 3n,
  ManageChannels: 1n << 4n,
  ManageGuild: 1n << 5n,
  AddReactions: 1n << 6n,
  ViewAuditLog: 1n << 7n,
  PrioritySpeaker: 1n << 8n,
  Stream: 1n << 9n,
  ViewChannel: 1n << 10n,
  SendMessages: 1n << 11n,
  SendTTSMessages: 1n << 12n,
  ManageMessages: 1n << 13n,
  EmbedLinks: 1n << 14n,
  AttachFiles: 1n << 15n,
  ReadMessageHistory: 1n << 16n,
  MentionEveryone: 1n << 17n,
  UseExternalEmojis: 1n << 18n,
  ViewGuildInsights: 1n << 19n,
  Connect: 1n << 20n,
  Speak: 1n << 21n,
  MuteMembers: 1n << 22n,
  DeafenMembers: 1n << 23n,
  MoveMembers: 1n << 24n,
  UseVAD: 1n << 25n,
  ChangeNickname: 1n << 26n,
  ManageNicknames: 1n << 27n,
  ManageRoles: 1n << 28n,
  ManageWebhooks: 1n << 29n,
  ManageGuildExpressions: 1n << 30n,
  UseApplicationCommands: 1n << 31n,
  RequestToSpeak: 1n << 32n,
  ManageEvents: 1n << 33n,
  ManageThreads: 1n << 34n,
  CreatePublicThreads: 1n << 35n,
  CreatePrivateThreads: 1n << 36n,
  UseExternalStickers: 1n << 37n,
  SendMessagesInThreads: 1n << 38n,
  UseEmbeddedActivities: 1n << 39n,
  ModerateMembers: 1n << 40n,
  ViewCreatorMonetizationAnalytics: 1n << 41n,
  UseSoundboard: 1n << 42n,
  CreateGuildExpressions: 1n << 43n,
  CreateEvents: 1n << 44n,
  UseExternalSounds: 1n << 45n,
  SendVoiceMessages: 1n << 46n,
  SendPolls: 1n << 49n
};

export const STRING_VARIANTS = {
  second: ['s', 'sec', 'secs', 'second', 'seconds', 'c', 'с', 'сек', 'секунда', 'секунду', 'секунды', 'секунд'],
  minutes: ['min', 'ьшт', 'mins', 'ьшты', 'minute', 'ьштгеу', 'minutes', 'ьштгеуы', 'm', 'ь', 'м', 'мин', 'минута', 'минуту', 'минуты', 'минут'],
  hour: ['h', 'р', 'hour', 'рщгк', 'hours', 'рщгкы', 'ч', 'час', 'часа', 'часов'],
  days: ['d', 'в', 'day', 'вфн', 'days', 'вфны', 'д', 'день', 'дня', 'дней'],
  week: ['w', 'ц', 'week', 'цуул', 'weeks', 'цуулы', 'н', 'нед', 'неделя', 'недели', 'недель', 'неделю'],
  month: ['mo', 'ьщ', 'mos', 'ьщы', 'month', 'ьщтер', 'months', 'ьщтеры', 'мес', 'месяц', 'месяца', 'месяцев'],
  year: ['y', 'нуфк', 'year', 'нуфкы', 'years', 'г', 'год', 'года', 'лет']
};

export const LIMIT_DURATION = 86400000 * 100;

export const TIME_NAMES = {
  second: ['секунду', 'секунды', 'секунд'],
  minutes: ['минуту', 'минуты', 'минут'],
  hour: ['час', 'часа', 'часов'],
  days: ['день', 'дня', 'дней'],
  week: ['неделю', 'недели', 'недель'],
  month: ['месяц', 'месяца', 'месяцев'],
  year: ['год', 'года', 'лет']
};

export const API_SCOPES = ['test', 'test1'] as const;
export type TApiScopes = (typeof API_SCOPES)[number];

export const SENSITIVE_KEYS: string[] = ['password'];

export const LOG_RETENTION_DAYS = 7;

export const WHITE_LIST_SERVERS: string[] = [
  '935210596557807626',
  '751009422683144203',
  '755715079189692427',
  '791088254606114877',
  '792724461165871134',
  '792729021192208384',
  '792733793428439070',
  '792742077792124948',
  '792771237200920587',
  '792772406376661002',
  '792772730578927686',
  '792773570220261397',
  '792775121030479883',
  '793109787423801374',
  '793109844856930304',
  '793110346495033375',
  '793110438056558622',
  '793110441366781983',
  '793476196763172916',
  '793476218116112384',
  '793476236894404628',
  '793476258569781258',
  '795318347302436895',
  '796480721207296040',
  '800090657925496863',
  '813348107042816040',
  '817894910673551420',
  '848992601515753482',
  '937036437579235429',
  '543799835652915241',
  '664111470782578708',
  '599706379296440320',
  '355656045600964609',
  '555334013255155712',
  '282282840840732672',
  '347728316557426688',
  '399241867914379265',
  '470981734863994881',
  '528635749206196232',
  '603603887668330496',
  '795021034230120448',
  '693824534163488838',
  '703596629814673428',
  '772869388147490846',
  '795021034230120448',
  '839951251449839686',
  '878649305563549756',
  '905140658174558229',
  '926126773010317352',
  '945397090513743912',
  '969305296558235678',
  '991055280563445821',
  '1036712610919370834',
  '1059360225662095522',
  '1097492392493461534',
  '982289183408267314',
  '1169978276551327844',
  '1193123681925353512',
  '1232344429755498496',
  '952303456222318693',
  '961666353780113448',
  '974335065121239081',
  '1013150903647346749',
  '527799726557364237',
  '1187682210208305272',
  '477547500232769536',
  '577511138032484360',
  '325607843547840522',
  '1228317360927019038',
  '1022882852926410783',
  '465086262383083520'
];

export const CHECK_EXPECT = ['afk_channel_id', 'default_message_notifications', 'system_channel_id', 'afk_timeout'];

export const WHITE_LIST_URLS: string[] = [
  'discord.com',
  'canary.discord.com',
  'media.discordapp.net',
  'ptb.discord.com',
  'discordapp.com',
  'cdn.discordapp.com',
  'forum.arizona-v.com',
  'arizona-v.com',
  'tenor.com'
];

export const REGIONS: Locations = {
  'brazil': 'Бразилия',
  'europe': 'Европа',
  'hongkong': 'Гонконг',
  'india': 'Индия',
  'japan': 'Япония',
  'russia': 'Россия',
  'singapore': 'Сингапур',
  'southafrica': 'Южная Африка',
  'sydney': 'Сидней',
  'us-central': 'Центральная США',
  'us-east': 'США-Восток',
  'us-south': 'США-Юг',
  'us-west': 'США-Запад'
};

export const VERIFICATION_LEVELS: VerificationLevels = {
  '0': 'Отсутствует',
  '1': 'Низкий - необходимо иметь подтвержденную электронную почту',
  '2': 'Средний - должны быть зарегистрированы в течение 5 минут',
  '3': 'Высокий - требуется 10 минут членства',
  '4': 'Самый высокий - требуется подтвержденный телефон'
};
export const EXPLICIT_CONTENT_LEVELS: ExplicitContentLevels = {
  '0': 'Не фильтровать',
  '1': 'Фильтровать сообщения от участников без ролей',
  '2': 'Фильтровать сообщения всех участников'
};

export const CHANNEL_TYPES: Record<ChannelType, string> = {
  [ChannelType.GuildText]: 'текстовом канале',
  [ChannelType.DM]: 'личном сообщении',
  [ChannelType.GuildVoice]: 'голосовом канале',
  [ChannelType.GroupDM]: 'беседе',
  [ChannelType.GuildCategory]: 'категории',
  [ChannelType.GuildAnnouncement]: 'канале новостей',
  [ChannelType.AnnouncementThread]: 'новостной ветке',
  [ChannelType.PublicThread]: 'публичной ветке',
  [ChannelType.PrivateThread]: 'приватной ветке',
  [ChannelType.GuildStageVoice]: 'stage-канале',
  [ChannelType.GuildDirectory]: 'списке серверов',
  [ChannelType.GuildForum]: 'форумном канале',
  [ChannelType.GuildMedia]: 'медиа-канале'
};

export const CHANNEL_TYPES_CHANNEL_LOG: Record<ChannelType, string> = {
  [ChannelType.GuildText]: 'Текстовый канал',
  [ChannelType.DM]: 'Личные сообщения',
  [ChannelType.GuildVoice]: 'Голосовой канал',
  [ChannelType.GroupDM]: 'Групповой чат',
  [ChannelType.GuildCategory]: 'Категория',
  [ChannelType.GuildAnnouncement]: 'Канал новостей',
  [ChannelType.AnnouncementThread]: 'Новостная ветка',
  [ChannelType.PublicThread]: 'Публичная ветка',
  [ChannelType.PrivateThread]: 'Приватная ветка',
  [ChannelType.GuildStageVoice]: 'Stage-канал',
  [ChannelType.GuildDirectory]: 'Список серверов',
  [ChannelType.GuildForum]: 'Форум-канал',
  [ChannelType.GuildMedia]: 'Медиа-канал'
};

export const ROLES_REACT_CONFIG = [
  {
    id: 1,
    guildId: '1117532103568007288',
    channelId: '1126131894153662614',
    messageId: '1250421772759732254',
    name: 'Arizona',
    roleId: '1126064181750276096',
    active: true
  },
  {
    id: 2,
    guildId: '1117532103568007288',
    channelId: '1126131894153662614',
    messageId: '1250421772759732254',
    name: 'Rodina',
    roleId: '1126101400481452183',
    active: true
  },
  {
    id: 3,
    guildId: '1117532103568007288',
    channelId: '1126131894153662614',
    messageId: '1250421772759732254',
    name: 'Arizona V',
    roleId: '1126101428860104787',
    active: true
  }
];

export const ECONOMIC_CONFIG = {
  isX: false,
  defaultMessage: 0.1,
  defaultVoice: 0.2,
  XMessage: 0.2,
  XVoice: 2
};

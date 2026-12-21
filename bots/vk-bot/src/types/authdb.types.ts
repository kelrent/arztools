export interface IAuthUser {
  id: number;
  login: string;
  vk_id: number | null;
  vk_name: string | null;
  ds_id: string | null;
  ds_name: string | null;
  ban_until: number;
  ban_reason: string | null;
  rmute_until: number;
  rmute_reason: null | string;
  password: string | null;
  is_staff: 0 | 1;
  created: string;
  updated: string;
  badges: string;
  token: string | null;
  reg_serial: string | null;
  last_serial: string | null;
  reg_ip: string | null;
  last_ip: string | null;
  last_tools_ver: string | null;
  last_tools_auth: string;
  day_streak: number;
  day_streak_max: number;
  tools_auth_count: number;
  tools_usage_time: number;
}

export interface IToolsUser {
  id: number;
  auth_id: number | null;
  nick: string;
  server: number;
  level: number;
  created: Date;
  updated: Date;
  r_ip: string | null;
  v_ip: string | null;
  l_ip: string | null;
  r_serial: bigint | null;
  l_serial: bigint | null;
  v_serial: bigint | null;
  version: string | null;
  reputation: number;
  on_vice: 0 | 1;
  on_mobile: 0 | 1;
}

export interface IUserDetail {
  nick: string;
  server: number;
  lvl: number;
  days: number;
  lastLogin: number;
}

export interface IAdminUser {
  id: number;
  regtime: number;
  vkid: number;
  vkname: string;
  vkpic: string;
  registration: number;
  nick: string;
  server: number;
  lvl: number;
  post: string;
  prefix: string;
  accept: number;
  scores: number;
  access: number;
  dateassign: number;
  promoted: number;
  reputation: number;
  gamerep: number;
  plusrep: number;
  days: number;
  reprimands: number;
  warns: number;
  jb: number;
  forum: string;
  discord: string;
  country: string;
  city: string;
  birthdate: number;
  destination: string;
  checkmark: string;
  inactive: number;
  nowinactive: number;
  note: string;
}

export enum AdminsLevel {
  'Игрок',
  'Младший модератор',
  'Модератор',
  'Старший модератор',
  'Администратор',
  'Куратор',
  'Заместитель Главного Администратора',
  'Главный Администратор',
  'Спец. Администратор'
}

export interface IUserDataTools {
  afk: number;
  lvl: number;
  rep: number;
  nick: string;
  activ: number;
  recon: number;
}

export interface IUserListTools {
  [key: string]: IUserDataTools;
}

export interface IDataAdmins {
  data: IUserListTools;
  count: number;
  record: {
    time: number;
    count: number;
  };
  report: number;
  update: {
    time: number;
    admin: string;
  };
}

export enum ServerTypes {
  'PROD',
  'TEST',
  'DEV'
}

export interface IAuthServer {
  id: number;
  number: number;
  project: string;
  name: string;
  type: ServerTypes;
  admin_settings: string | null;
  tools_settings: string | null;
  address: string;
  admins: string;
  spcarall: number;
  ao: string | null;
  staff: string;
}

export interface ILog {
  id: number;
  server: number;
  time: number;
  vkuser: number;
  log: string;
}

export interface IArchive {
  id: number;
  server: number;
  admin: number;
  vk: number;
  lvl: number;
  reason: string | null;
  fdate: number;
  ldate: number;
  ld: number;
  usernick: string | null;
  access: number;
  archive: string;
  sending: number;
  hide: number;
}

export interface IConferences {
  id: number;
  peer: number;
  pid: number;
  uid: number;
  server: number;
  name: string;
  access: number;
  admin: number;
  helper: number;
  chief: number;
  tech: number;
  zapros: number;
  develop: number;
  techitog: number;
  kick: number;
  addhelp: number;
  addadm: number;
  inactive: number;
  accept: number;
  reg: number;
  zaproswo: number;
  admform: number;
  badm: number;
  info: number;
  giveoff: number;
  sayhello: number;
  readonly: number;
}

export interface ILevelList {
  id: number;
  lvl: string | null;
  access: string | null;
}

export interface IServerStats {
  id: number;
  server_id: number;
  datetime: Date;
  report_count: number;
  admins_count: number;
  players_count: number;
}

export interface IServerList {
  id: number;
  connected: number;
  transfer: string; // JSON string, может потребоваться парсить для работы с объектом
  scores: string | null; // JSON объект
  servername: string;
  acceptnick: string | null;
  forms: number;
  public: number;
  reprimands: number;
  warns: number;
  jb: number;
  leader: string; // JSON string, может потребоваться парсить для работы с объектом
  obzvon: string; // JSON string, может потребоваться парсить для работы с объектом
  vosst: string; // JSON string, может потребоваться парсить для работы с объектом
  perevod: string; // JSON string, может потребоваться парсить для работы с объектом
  judge: string; // JSON string, может потребоваться парсить для работы с объектом
  lvlpass: string; // JSON string, может потребоваться парсить для работы с объектом
  jbinfo: string; // Двоичные данные, можно использовать Buffer в Node.js или строку
}

export type IKeyServerList = 'obzvon' | 'leader' | 'vosst' | 'perevod' | 'judge';

export interface IOnline {
  id: number;
  nick: string;
  server: number;
  date: string;
  data: string;
  created_at: string;
}

export interface IInActive {
  id: number;
  server: number;
  vkid: number;
  nick: string;
  lvl: number;
  reason: string;
  start: number;
  end: number;
  status: number;
  admin: number;
}

export interface IAdmForm {
  id: number;
  status: number;
  server: number;
  vkid: number;
  vkname: string;
  isnew: number;
  nick?: string | null;
  newnick?: string | null;
  name?: string | null;
  birth: number;
  reason?: string | null;
  forum?: string | null;
  accounts: string;
  mails: string;
  discord?: string | null;
  start: number;
  end: number;
  lvl: number;
  time: number;
  admin: number;
  ip?: string | null;
}

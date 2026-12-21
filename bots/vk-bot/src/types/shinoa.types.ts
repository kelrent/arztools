export interface ShinoaAPIResponse<T> {
  data: T;
}

export type IShinoaAPIBusinessResponse = ShinoaAPIResponse<
  Array<{
    id: number;
    type: number;
    name: string;
    owner: string;
    deputy: string[];
    money: number;
    donate: number;
    btc: number;
    products: number;
  }>
>;

export interface IShinoaAPIPunishBan {
  nickname: string;
  admin: string;
  reason: string;
  bandate: string;
  unbandate: string;
}

export interface IShinoaAPIPunish {
  date: string;
  nickname: string;
  reason: string;
}

export interface IShinoaAPIPunishResponse {
  ban: IShinoaAPIPunishBan | null;
  punish: IShinoaAPIPunish[] | null;
}

export interface IShinoaAPIPlayerBusiness {
  id: number;
  type: number;
  name: string;
  owner: string;
  deputy: string[];
  money: number;
  donate: number;
  btc: number;
  products: number;
}

export interface IShinoaAPIPlayerCar {
  carplate: string;
  cost: number;
  id: number;
  insurance_explosion: number;
  insurance_fine: number;
  insurance_percent: number;
  insurance_term: string;
  keyer: string;
  mileage: number;
  model: number;
  name: string;
  owner: string;
  price_gos: number;
  tax: number;
}

export interface IShinoaAPIPlayerHouse {
  id: number;
  owner: string;
  room_owner_0: string;
  room_owner_1: string;
  room_owner_2: string;
  room_owner_3: string;
  room_owner_4: string;
  cost: number;
  money: number;
  class: number;
  communal: number;
  garage: boolean;
  basement: boolean;
  miner_basement: boolean;
  isFlat: boolean;
  price_gos: number;
  insurance_term: string;
  insurance_percent: number;
  withoutTax: string;
}

export interface IShinoaAPIPlayerInfo {
  id: number;
  name: string;
  reg_ip: string;
  old_ip: string;
  last_ip: string;
  last_login: string;
  accept_ip: string;
  email: string;
  vk_id: number | null;
  tg_id: number | null;
  reg_date: string;
  level: number;
  exp: number;
  warns: number;
  jail_time: number;
  mute_time: number;
  admin_level: number;
  donate: number;
  inactive_donate: number;
  cash: number;
  bank: number;
  deposit: number;
  individual_account: number;
  individual_account_2: number;
  individual_account_3: number;
  individual_account_4: number;
  individual_account_5: number;
  individual_account_6: number;
  vip: number;
  vip_time: string;
  add_vip_time: string;
  bought_slots_count: number;
  online: number;
  leader: number;
  member: number;
  rank: number;
  skin: number;
  upgrade_schumacher: number;
  upgrade_freeloader: number;
  upgrade_businessman: number;
  upgrade_tablet: number;
  upgrade_carskill: number;
  upgrade_houseupdate: number;
  upgrade_nalog: number;
  upgrade_more_businessman: number;
  upgrade_pension: number;
  upgrade_rassrochka: number;
  upgrade_autopark: number;
}

export interface IShinoaAPIPlayerInventoryItem {
  owner_id: number;
  slot_id: number;
  item_id: number;
  item_name: string;
  type: number;
  amount: number;
  color_id: number;
  enchanted: number;
  unic_id: number;
  end_date: string;
}

export interface IShinoaAPIPlayerInventory {
  stock: IShinoaAPIPlayerInventoryItem[];
  skin_items: IShinoaAPIPlayerInventoryItem[];
  skin: IShinoaAPIPlayerInventoryItem[];
  weapon_items: IShinoaAPIPlayerInventoryItem[];
  extra_items: IShinoaAPIPlayerInventoryItem[];
  wallet: IShinoaAPIPlayerInventoryItem[];
  sputniks: IShinoaAPIPlayerInventoryItem[];
}

export interface IShinoaAPIPlayerSputnikItem {
  id: number;
  name: string;
}

export interface IShinoaAPIPlayerSputnik {
  slot_id: number;
  type: number;
  item: IShinoaAPIPlayerSputnikItem;
  name: string;
  level: number;
  spawned: number;
  blocked: string;
  rented: string;
}

export interface IShinoaAPIPlayerTrailer {
  id: number;
  owner_id: number;
  owner_name: string;
  money: number;
}

export interface IShinoaAPIPlayerWebsite {
  accountId: number;
  authCount: number;
  authenticatedAt: number;
  isInactive: number;
  serverId: number;
  tiedUpAt: number;
  tiedUpBy: string | null;
}

export interface IShinoaAPIAdmin {
  id: number;
  name: string;
  level: number;
  online: number | null;
  last_auth_attempt: string;
  last_auth: string;
  time_diff: string;
  reg_ip: string;
  last_ip: string;
  reputation: number;
}

export interface IShinoaAPIPlayerGame {
  account_id: number;
  account_name: string;
  server_id: number;
  server_is_mobile: number;
  vk_user_id: number | null;
  vk_first_name: string | null;
  vk_last_name: string | null;
  attach_complete_timestamp: string;
  attach_ip: string;
  tiedUpBy: string;
  vkId: number;
}

export type IShinoaAPIAdminInfo = ShinoaAPIResponse<IShinoaAPIAdmin[]>;

export type IShinoaAPIPlayerResponse = ShinoaAPIResponse<{
  business: IShinoaAPIPlayerBusiness[];
  cars: IShinoaAPIPlayerCar[];
  house: IShinoaAPIPlayerHouse[];
  info: IShinoaAPIPlayerInfo;
  inventory: IShinoaAPIPlayerInventory;
  sputniks: IShinoaAPIPlayerSputnik[];
  trailer: IShinoaAPIPlayerTrailer | null;
  website: (IShinoaAPIPlayerWebsite & Record<'vkId', number | undefined>)[];
}>;

export interface IShinoaAPIChangeNameRecord {
  account_id: number;
  date: string;
  new: string;
  old: string;
}

export type IShinoaAPINameResponse = ShinoaAPIResponse<IShinoaAPIChangeNameRecord[] | null>;

export type IShinoaAPIGetByVKIDResponse = ShinoaAPIResponse<{
  game: IShinoaAPIPlayerGame[];
}>;

export interface IShinoaAPIEmailAccount {
  id: number;
  serverId: number;
  username: string;
}

export type IShinoaAPIGetByEMailResponse = ShinoaAPIResponse<IShinoaAPIEmailAccount[]> & { errors: unknown[] };

export interface IShinoaAPIGetByTelegramIdAccount {
  account_id: number;
  account_name: string;
  server_id: number;
  server_is_mobile: number;
  telegram_user_id: number;
  telegram_user_name: string;
  attach_complete_timestamp: string;
  attach_ip: string;
}

export type IShinoaAPIGetByTelegramId = IShinoaAPIGetByTelegramIdAccount[];

import { config } from 'dotenv';
import env from 'env-var';

const { get } = env;

const local = process.env.ZENO_LOCAL === '1';
if (!local) config({ path: '.env.' + process.env.NODE_ENV });

export const START_TIME: Date = new Date();
export const DB_DSN_VKBOT = get('DB_DSN_VKBOT').required(true).asString();
export const DB_DSN_TOOLS = get('DB_DSN_TOOLS').required(true).asString();
export const DB_DSN_AUTH = get('DB_DSN_AUTH').required(true).asString();
export const DB_DSN_ADMINS = get('DB_DSN_ADMINS').required(true).asString();
export const DB_DSN_LEADERS = get('DB_DSN_LEADERS').required(true).asString();
export const DB_DSN_REDIS = get('DB_DSN_REDIS').required(true).asString();
export const VK_GROUP_TOKEN = get('VK_GROUP_TOKEN').required(true).asString();
export const VK_USERBOT_TOKEN = local ? '' : get('VK_USERBOT_TOKEN').required(true).asString();
export const VK_WIDGET_TOKEN = local ? '' : get('VK_WIDGET_TOKEN').required(true).asString();
export const ARIZONA_V_API_URL = local ? '' : get('ARIZONA_V_API_URL').required(true).asString();
export const ARIZONA_V_API_KEY = local ? '' : get('ARIZONA_V_API_KEY').required(true).asString();
export const SHINOA_KEY = local ? '' : get('SHINOA_KEY').required(true).asString();
export const SHINOA_API_TOKEN = local ? '' : get('SHINOA_API_TOKEN').required(true).asString();
export const GOOGLE_CLOUD_KEY = local ? '' : get('GOOGLE_CLOUD_KEY').required(true).asString();
export const VK_CHAT_STAFF = local ? 0 : get('VK_CHAT_STAFF').required(true).asInt();
export const VK_CHAT_USERS = local ? 0 : get('VK_CHAT_USERS').required(true).asInt();
export const VK_CHAT_LOGS = local ? 0 : get('VK_CHAT_LOGS').required(true).asInt();
export const VK_CHAT_PARLAMENT = local ? 0 : get('VK_CHAT_PARLAMENT').required(true).asInt();
export const VK_CHAT_GOSDUMA = local ? 0 : get('VK_CHAT_GOSDUMA').required(true).asInt();
export const VK_CHAT_ADMINS = get('VK_CHAT_ADMINS').required(true).asInt();
export const VK_CHAT_REDROOM = local ? 0 : get('VK_CHAT_REDROOM').required(true).asInt();
export const VK_CHAT_TECH_ASSIST = local ? 0 : get('VK_CHAT_TECH_ASSIST').required(true).asInt();
export const USER_BOT_ID = local ? 0 : get('USER_BOT_ID').required(true).asInt();
export const MAIN_GROUP_ID = get('MAIN_GROUP_ID').required(true).asIntNegative();
export const SITES_DIR = get('SITES_DIR').required(true).asString();
export const DISCORD_TOKEN = local ? '' : get('DISCORD_TOKEN').required(true).asString();
export const TG_API_ID = local ? 0 : get('TG_API_ID').required(true).asInt();
export const TG_API_HASH = local ? '' : get('TG_API_HASH').required(true).asString();

// Development only
export const PROXY_ADDRESS = local ? '' : get('PROXY_ADDRESS').default('').asString();

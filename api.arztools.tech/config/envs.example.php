<?php
const DB_LOGIN = "login";
const DB_PASSWORD = "password";
const DB_NAMES = [ 
	"default" => "arizona_admins",
	"arizona_bot" => "arizona_bot",
	"arizona_auth" => "arizona_auth",
	"arizona_tools" => "arizona_tools"
];

const REDIS_ADDR = "127.0.0.1";
const REDIS_PORT = 6379;
const REDIS_PASS = "password";

const LOCALHOST_ADDRESS = "185.137.233.70";
const SERVER_LOCATION = "St. Petersburg, Russia";

const USER_BOT_TOKEN = "token";
const MAIN_BOT_TOKEN = "token";

const DEV_USER_BOT_TOKEN = "token";
const DEV_MAIN_BOT_TOKEN = "token";

const YANDEX_CLOUD_KEY = "token";

const SHINOA_TOKEN = "token";

const LOGS_USER_A = "user";
const LOGS_PASS_A = "pass";
const LOGS_TOTP_A = "key";

const LOGS_USER_R = "user";
const LOGS_PASS_R = "pass";
const LOGS_TOTP_R = "key";

const ACCEPT_MAIL = "acceptluxfero@gmail.com";
const ACCEPT_PASSWORD = "password";

const USERBOT_ID = 698345048; // vk.ru/az_root
const MAINGROUP_ID = -194816526; // vk.ru/arztools
const GUEST_FIVE_ID = 1025265857; // vk.ru/arztools_guest

const CHAT_MAIN = 2000000004; // Президиум
const CHAT_TEAM = 2000000005; // Штаб
const CHAT_LOGS = 2000000006; // Пуки-каки (logs)
const CHAT_AADM = 2000000471; // Парламант (arizona)
const CHAT_RADM = 2000000489; // Гос-дума (rodina)

const CHAT_MAIN_UBOT = 2000000021; // Президиум для Arizona Root

const CHAT_QA_A = 0000000000; // Тестеры Аризоны
const CHAT_QA_R = 2000000870; // Тестеры Родины

const STAFF = [ 
	"Roy" => 294033417,
	"Cosmo" => 331638453,
	"Root" => 698345048,
	"Rice" => 324119075,
	"Elvis" => 454899289,
	"Kazah" => 320677215,
	"ADust" => 350265051
];

const TOOLS_USER_COLORS = [
	3 => [ [ 1, 1, 0 ], [ 0, 1, 0 ] ] // Cosmo
];

const SPECIAL_ADMINS_STAFF = [
	"Roy_Shelby" => [
		"post"  => "Спец. Администратор", "name" => "Алексей", "level" => 8,
		"reprs" => 0, "warns" => 0, "cmpls" => 0,
	],
	"Sam_Mason" => [
		"post"  => "Спец. Администратор", "name" => "Станислав", "level" => 8,
		"reprs" => 0, "warns" => 0, "cmpls" => 0,
	],
	"Conor" => [
		"post"  => "Спец. Администратор", "name" => "Павел", "level" => 8,
		"reprs" => 0, "warns" => 0, "cmpls" => 0,
	],
	"Cad_Bane" => [
		"post"  => "Тех. Администратор", "name" => "Аноним", "level" => 5,
		"reprs" => 0, "warns" => 0, "cmpls" => 0,
	],
	"Arizona_Tools" => [
		"post"  => "Бот", "name" => "Бот", "level" => 5,
		"reprs" => 0, "warns" => 0, "cmpls" => 0,
	],
	"Jeffy_Cosmo" => [
		"post"  => "Разработчик Arizona Tools", "name" => "Александр", "level" => 4,
		"reprs" => 0, "warns" => 0, "cmpls" => 0,
	],
	"Jelly_Cosmo" => [
		"post"  => "Разработчик Arizona Tools", "name" => "Кирилл", "level" => 4,
		"reprs" => 0, "warns" => 0, "cmpls" => 0,
	],
];

const BEARER_LIST = [ 
	"token" => [ 
		"nick" => "nick",
		"allowed_ips" => [ "0.0.0.0" ],
		"allowed_methods" => [ 
			"some_method"
		]
	]
];

const MAINTENANCE_BREAK = false;
const CONTACT_LINK = "vk.ru/cosui";
const ROOT_DIR = "/path/to/api.arztools.tech";
const STORAGE_DIR = "/path/to/storage.arztools.tech";
const DEBUG_LOG_PATH = ROOT_DIR . "/logs/debug.log";
const DEFAULT_USER_AVATAR_URL = "https://api.arztools.tech/img/auth/default_avatar.jpg";
const AVATAR_BASE_URL = 'https://api.arztools.tech/img/auth/avatars';
const UPDATEINFO_COOLDOWN = 30;
const VK_BYPASS = false;
const SHINOA_BYPASS = false;

define(
	"DAY_STREAK_NO_RESET", 
	time() < strtotime("2025-04-04")
);

const VERSIONS = [ 
	'arizona' => 'https://pc.az-ins.com/resource/scripts/tools/arizona/version.json',
	'rodina' => 'https://pc.az-ins.com/resource/scripts/tools/rodina/version.json',
	'five' => 'https://pc.az-ins.com/resource/scripts/tools/five/update.json',
	'arizona_mobile' => 'https://pc.az-ins.com/resource/scripts/tools/arizona_mobile/version.json',
	'rodina_mobile' => 'https://pc.az-ins.com/resource/scripts/tools/rodina_mobile/version.json'
];
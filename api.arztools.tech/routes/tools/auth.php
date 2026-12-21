<?php
include_once ROOT_DIR . "/util/shinoa-api.php";

$token = filter_input(INPUT_POST, 'token');
$nick = filter_input(INPUT_POST, 'nick');
$address = filter_input(INPUT_POST, 'server');
$serial = filter_input(INPUT_POST, 'serial');

$project = getToolsProject();
$game = getGameProject();
$user_ip = getCurrentUserIP();

checkScriptVersion();

if (!isset($token, $nick, $address, $serial)) {
	sendResponse(false, 1, "Ошибка авторизации, повторите позже..");
} elseif (!isAuthTokenValid($token)) {
	sendResponse(false, 2, "Ключ авторизации указан неверно");
} elseif (!isSampNameValid($nick)) {
	sendResponse(false, 3, "Ваш никнейм ({$nick}) невалидный, перезайдите..");
} elseif (!preg_match("/^(\S+:\d{1,5})$/", $address)) {
	sendResponse(false, 4, "Адрес вашего сервера выглядит странно, попробуйте позже..", [ 
		"received" => $address
	]);
} elseif (!is_numeric($serial) || $serial == "0") {
	sendResponse(false, 5, "Ошибка авторизации, повторите позже..", [ 
		"received" => $serial
	]);
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [ $token ]);
checkUserinfo($userinfo, false);

$last_auth = strtotime($userinfo->last_tools_auth);
if (date("Y-m-d") !== date("Y-m-d", $last_auth)) {
    if (time() - $last_auth >= 172_800 && !DAY_STREAK_NO_RESET) {
        $userinfo->day_streak = 1;
    } else {
        $userinfo->day_streak++;
    }
	$userinfo->day_streak_max = max($userinfo->day_streak_max, $userinfo->day_streak);
}

$backup_last = getToolsBackupTime($userinfo->id, $project);
$badges = getToolsBadges($userinfo);
$server_id = -1;
$server_info = null;
$server_list = [];
$isVC = false;
$vk_user = [ 
	"first_name" => null,
	"last_name" => null,
	"full_name" => "Arizona Tools",
	"avatar" => DEFAULT_USER_AVATAR_URL,
	"url" => "https://vk.ru/arztools"
];

if (preg_match("/^\[(\d{2})\](.+)/", $nick, $nick_match)) {
	$server_id = intval($nick_match[1]);
	$nick = $nick_match[2];
}

R::selectDatabase("arizona_auth");
foreach (R::findAll("servers") as $s) {
	if (!isset($s->address)) {
		continue;
	}

	$p1 = $game == "arizona" && $s->project == "Arizona RP";
	$p2 = $game == "rodina" && $s->project == "Rodina RP";
	$p3 = $game == "five" && $s->project == "Arizona V";

	if ($p1 || $p2 || $p3) {
		if (!preg_match("/^(\S+):(\S+)$/", $s->address, $match_address)) {
			continue;
		}

		$server_list[] = [ 
			"i" => $s->number,
			"n" => $s->name,
			"h" => $match_address[1],
			"p" => $match_address[2]
		];
	}

	if ($server_info === null) {
		$redirects = @json_decode($s->redirects) ?? [];
		if ($s->address == $address || in_array($address, $redirects)) {
			if ($server_id === -1) {
				$server_id = $s->number;
			}
			$isVC = $s->number == 1000;
			$server_info = $s;
		}
	}
}

if ($server_info === null) {
	if (userHasBadge($badges, "tester")) {
		switch ($game) {
			case "arizona":
				$server_id = 0;
				break;
			case "rodina":
				$server_id = 500;
				break;
			case "five":
				$server_id = 2000;
				break;
			default:
				$server_id = 666;
		}
		$server_info = R::findOne("servers", "number = ?", [ $server_id ]);
	} elseif (userHasBadge($badges, "special_access")) {
		$server_id = 666;
		$server_info = R::findOne("servers", "number = ?", [ $server_id ]);
	}

	if (!is_object($server_info)) {
		sendResponse(false, 8, "Скрипт недоступен на этом сервере", [ "address" => $address ]);
	}
}

if (!VK_BYPASS) {
	$response = VK_getuser($userinfo->vk_id, [ "photo_200", "has_photo", "screen_name" ]);
	if ($response === false) {
		sendResponse(false, 9, "Не удалось загрузить аккаунт (Ошибка VK)");
	} else {
		$vk_user["full_name"] = "{$response["first_name"]} {$response["last_name"]}";
		if (!preg_match("/[^a-zа-яё0-9\-\s]/iu", mb_strtolower($vk_user["full_name"]))) {
			$vk_user["first_name"] = $response["first_name"];
			$vk_user["last_name"] = $response["last_name"];
		}
		if ($response["has_photo"] !== 0) {
			$vk_user["avatar"] = cacheUserAvatar($response["photo_200"], $userinfo->id);
		} else {
			$vk_user["avatar"] = DEFAULT_USER_AVATAR_URL;
		}
		$vk_user["url"] = "https://vk.ru/{$response["screen_name"]}";
	}
}

R::selectDatabase("arizona_tools");
$findSettings = R::findAll("settings", "id > 1");
$global_settings = [];
foreach ($findSettings as $setting) {
	$value = $setting[ $game ];
	if ($value === null) {
		continue;
	} elseif ($setting["type"] === "bool") {
		$value = filter_var($value, FILTER_VALIDATE_BOOLEAN);
	} elseif ($setting["type"] === "int") {
		$value = filter_var($value, FILTER_VALIDATE_INT);
	} elseif ($setting["type"] === "float") {
		$value = filter_var($value, FILTER_VALIDATE_FLOAT);
	}
	$global_settings[ $setting["name"] ] = $value;
}

R::selectDatabase("default");
$tech_dialog = R::findOne("conferences", "server = ? AND tech = 1", [ $server_id ]);
$is_tech_available = is_object($tech_dialog);

$rmute_status = 0;
if ($userinfo->rmute_until === -1) {
	$rmute_status = 2;
} elseif ($userinfo->rmute_until > 0) {
	$rmute_status = 1;
}

$admins_server = R::findOne("serverlist", "id = ?", [$isVC ? 1000 : $server_id]);
$admins_users = $admins_server?->connected
	? R::findAll("users", "server = ? AND access > 0 AND accept = 1", [$server_id])
	: [];
$admins_data = getAdminsSiteData($admins_server, $admins_users, $nick);

R::selectDatabase("arizona_tools");
$gameinfo = R::findOne("users", "nick = ? AND server = ?", [ $nick, $server_id ]);

// USER EXIST //
if (is_object($gameinfo)) {
	if ($gameinfo->auth_id !== NULL && $gameinfo->auth_id !== $userinfo->id) {
		R::selectDatabase("arizona_auth");
		$owner = R::findOne("users", "id = ?", [ $gameinfo->auth_id ]);
		sendResponse(false, 10, "Этот никнейм уже привязан к пользователю {$owner->vk_name}", [ 
			"owner_vk" => $vk_user["url"],
			"owner_id" => $gameinfo->auth_id,
			"nick" => $nick
		]);
	}

	if (!SHINOA_BYPASS && $game === "arizona" && $server_id > 0) {
		$admin_info = checkAdminFromLogs($nick, $server_id);
		$err = @$admin_info["error"];

		if ($err) {
			if ($err["code"] === 0) {
				$player_nick = vice_nick($server_id, $nick);
				sendResponse(false, 11, "Shinoa: {$player_nick} - не администратор", [ 
					'shinoa' => $err["message"]
				]);
			} else {
				sendResponse(false, 11, "Shinoa: Ошибка сервиса (#{$err["code"]}), попробуйте позже..", [ 
					'shinoa' => $err["message"]
				]);
			}
		}
	}

	$gameinfo->is_glow = $userinfo->day_streak >= 200;
	$gameinfo->auth_id = $userinfo->id;
	R::store($gameinfo);

	$send_login_warning = $userinfo->last_serial != $serial;

	$userinfo->reg_serial ??= $serial;
	$userinfo->last_serial = $serial;
	$userinfo->reg_ip ??= $user_ip;
	$userinfo->last_ip = $user_ip;
	$userinfo->vk_name = $vk_user["full_name"];
	$userinfo->updated = date('Y-m-d H:i:s');
	$userinfo->last_tools_ver = $_SERVER["HTTP_USER_AGENT"];
	$userinfo->last_tools_auth = date('Y-m-d H:i:s');
	$userinfo->tools_auth_count++;

	R::selectDatabase("arizona_auth");
	if (!R::store($userinfo)) {
		sendResponse(false, 12, "Не удалось загрузить аккаунт, попробуйте позже..");
	}

	if ($send_login_warning) {
		$ip_info = checkIP($user_ip, [ "lat", "lon" ]);
		VK_sendMessage(
			$userinfo->vk_id,
			"⚠ Внимание! Мы заметили, что кто-то (надеемся, что это вы) авторизовался в Arizona Tools с нового устройства. Если это не были вы, пожалуйста, как можно скорее измените свой код авторизации в вашем личном кабинете на сайте: https://auth.arztools.tech/profile\n\nАккаунт: {$nick} (сервер №{$server_id})\nIP-адрес: {$user_ip}",
			null,
			@$ip_info["lat"],
			@$ip_info["lon"]
		);
	}

	saveLogin($userinfo->id, $nick, $server_id, $serial, $user_ip);

	sendResponse(true, 0, "Успешная авторизация", [ 
		"type" => "update",
		"server_id" => $server_id,
		"first_name" => $vk_user["first_name"],
		"last_name" => $vk_user["last_name"],
		"avatar" => $vk_user["avatar"],
		"link" => $vk_user["url"],
		"game" => [ 
			"nick" => $nick,
			"server" => $server_id,
			"is_vc" => $isVC
		],
		"server_list" => $server_list,
		"backup_last" => $backup_last,
		"tech_system" => $is_tech_available,
		"admins_data" => $admins_data,
		"repmute" => $rmute_status,
		"badges" => $badges,
		"global" => $global_settings
	] + (SHINOA_BYPASS ? [ "strict_mode" => true ] : []));
}

// NEW USER //
if (!SHINOA_BYPASS && $game === "arizona" && $server_id > 0) {
	$admin_info = checkAdminFromLogs($nick, $server_id);
	$err = @$admin_info["error"];

	if ($err) {
		if ($err["code"] === 0) {
			$player_nick = vice_nick($server_id, $nick);
			sendResponse(false, 13, "Shinoa: {$player_nick} - не администратор", [ 
				'shinoa' => $err["message"]
			]);
		} else {
			sendResponse(false, 13, "Shinoa: Ошибка сервиса (#{$err["code"]}), попробуйте позже..", [ 
				'shinoa' => $err["message"]
			]);
		}
	}
}

$userinfo->reg_serial ??= $serial;
$userinfo->last_serial = $serial;
$userinfo->reg_ip ??= $user_ip;
$userinfo->last_ip = $user_ip;
$userinfo->vk_name = $vk_user["full_name"];
$userinfo->updated = date('Y-m-d H:i:s');
$userinfo->last_tools_ver = $_SERVER["HTTP_USER_AGENT"];
$userinfo->last_tools_auth = date('Y-m-d H:i:s');
$userinfo->tools_auth_count++;

R::selectDatabase("arizona_auth");
if (!R::store($userinfo)) {
	sendResponse(false, 14, "Не удалось загрузить аккаунт, попробуйте позже..");
}

$ip_info = checkIP($user_ip, [ "lat", "lon" ]);
VK_sendMessage(
	$userinfo->vk_id,
	"ℹ С вашей учётной записи обнаружен вход в новый аккаунт!\nЕсли это сделали не вы, пожалуйста, как можно скорее измените свой код авторизации в вашем личном кабинете на сайте: https://auth.arztools.tech/profile\n\nАккаунт: {$nick} (сервер №{$server_id})\nIP-адрес: {$user_ip}",
	null,
	@$ip_info["lat"],
	@$ip_info["lon"]
);

saveLogin($userinfo->id, $nick, $server_id, $serial, $user_ip);

sendResponse(true, 0, "Успешная регистрация", [ 
	"type" => "create",
	"server_id" => $server_id,
	"first_name" => $vk_user["first_name"],
	"last_name" => $vk_user["last_name"],
	"avatar" => $vk_user["avatar"],
	"link" => $vk_user["url"],
	"game" => [ 
		"nick" => $nick,
		"server" => $server_id,
		"is_vc" => $isVC
	],
	"server_list" => $server_list,
	"backup_last" => $backup_last,
	"tech_system" => $is_tech_available,
	"admins_data" => $admins_data,
	"repmute" => $rmute_status,
	"badges" => $badges,
	"global" => $global_settings
] + (SHINOA_BYPASS ? [ "strict_mode" => true ] : []));
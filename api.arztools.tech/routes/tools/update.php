<?php
$input = filter_input_array(INPUT_POST, [
    'token'  => FILTER_DEFAULT,
    'nick'   => FILTER_DEFAULT,
    'ip'     => FILTER_DEFAULT,
    'lvl'    => FILTER_VALIDATE_INT,
    'count'  => FILTER_VALIDATE_INT,
    'admins' => FILTER_DEFAULT,
    'report' => FILTER_VALIDATE_INT
]);

extract($input);

$project = getToolsProject();
$game = getGameProject(null, true);
$user_ip = getCurrentUserIP();
 
if (!isset($token, $nick, $ip, $lvl, $count, $admins, $report)) {
	sendResponse(false, 666, "Ошибка доступа");
} elseif (!isAuthTokenValid($token)) {
	sendResponse(false, 666, "Ошибка доступа");
} elseif (!isSampNameValid($nick)) {
	sendResponse(false, 666, "Не удалось определить ваш никнейм");
} elseif (!preg_match("/^(\S+:\d{1,5})$/", $ip)) {
	sendResponse(false, 666, "Не удалось определить ваш сервер");
} elseif ($game === "unknown") {
	sendResponse(false, 666, "Не удалось определить ваш клиент");
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [$token]);
checkUserinfo($userinfo, false);

// Если в отправленном /admins нет самого отправителя o_O
$admins = json_decode($admins, true) ?: [];
if (!array_key_exists($nick, $admins)) {
	sendResponse(false, 666, "Что-то пошло не так, попробуйте перезайти..");
}

$badges = getToolsBadges($userinfo) ?? [];
$isVC = false;
$server_id = -1;
$base_nick = $nick;
$server_info = null;

if (preg_match("/^\[(\d{2})\](.+)/", $nick, $nick_match)) {
	$server_id = (int) $nick_match[1];
	$base_nick = $nick_match[2];
}

R::selectDatabase("arizona_auth");
$server_list = R::findAll("servers", "project = ?", [$game]);
foreach ($server_list as $s) {
	if (!isset($s->address)) {
		continue;
	}

	$redirects = @json_decode($s->redirects) ?? [];
	if ($s->address === $ip || in_array($ip, $redirects)) {
		if ($server_id === -1) {
			$server_id = $s->number;
		}
		$isVC = $s->number == 1000;
		$server_info = $s;
		break;
	}
}

if (!isset($server_info)) {
	R::selectDatabase("arizona_auth");
	if (userHasBadge($badges, "tester")) {
		switch ($game) {
			case "Arizona RP":
				$server_id = 0;
				break;
			case "Rodina RP":
				$server_id = 500;
				break;
			case "Arizona V":
				$server_id = 2000;
				break;
			default:
				$server_id = 666;
		}
	} elseif (userHasBadge($badges, "special_access")) {
		$server_id = 666;
	}

	foreach ($server_list as $server) {
		if ($server->number == $server_id) {
			$server_info = $server;
			break;
		}
	}

	if (!is_object($server_info)) {
		sendResponse(false, 666, "У вас больше нет доступа к этому серверу");
	}
}

$new_badge_notf = include_once ROOT_DIR . "/util/badges_handler.php";

R::selectDatabase("default");
$admins_server = R::findOne("serverlist", "id = ?", [$isVC ? 1000 : $server_id]);
$admins_users = $admins_server?->connected
	? R::findAll("users", "server = ? AND access > 0 AND accept = 1", [$server_id])
	: [];

R::selectDatabase('arizona_tools');
$where_server = $isVC ? "on_vice = ?" : "server = ?";
$param_server = $isVC ? 1 : $server_id;
$active_users = R::findAll(
	"users",
	"({$where_server} AND updated >= NOW() - INTERVAL 90 SECOND) OR (nick = ? AND server = ?)",
	[$param_server, $base_nick, $server_id]
);

$userlist = [];
$gameinfo = R::dispense("users");

foreach ($active_users as $user) {
	if ($user->nick == $base_nick && $user->server == $server_id) {
		if ($user->auth_id !== $userinfo->id) {
			sendResponse(false, 666, "Сессия принудительно завершена, авторизуйтесь заново", [
				"user" => [
					"game_id" => $user->id,
					"auth_id" => $user->auth_id,
					"on_vice" => $user->on_vice
				],
				"token_id" => $userinfo->id,
				"nick" => $base_nick,
				"server" => $server_id
			]);
		}
		$gameinfo = $user;
	}

	$admin_nick = $user->on_vice
		? vice_nick($user->server, $user->nick)
		: $user->nick;

	if ($project === "Arizona" || $project === "MobileA") {
		$userlist[$admin_nick] = [];
		$userlist[$admin_nick]["status"] = (bool) true;
		$userlist[$admin_nick]["mobile"] = (bool) $user->on_mobile;
		$userlist[$admin_nick]["glow"] = (bool) $user->is_glow;

		if (array_key_exists($user->auth_id, TOOLS_USER_COLORS)) {
			$userlist[$admin_nick]["color"] = TOOLS_USER_COLORS[$user->auth_id];
		}
	} else {
		$userlist[] = $admin_nick;
	}
}

$gameinfo->auth_id ??= $userinfo->id;
$gameinfo->nick ??= $base_nick;
$gameinfo->server ??= $server_id;
$gameinfo->level = $lvl;

$gameinfo->r_ip ??= $user_ip;
$gameinfo->v_ip ??= $user_ip;
$gameinfo->l_ip = $user_ip;

$gameinfo->r_serial ??= $userinfo->last_serial;
$gameinfo->v_serial ??= $userinfo->last_serial;
$gameinfo->l_serial = $userinfo->last_serial;

$gameinfo->reputation = @$admins[$nick]["rep"] ?? 0;
$gameinfo->version = $_SERVER["HTTP_USER_AGENT"];
$gameinfo->on_mobile = $project === "MobileA";
$gameinfo->on_vice = $isVC ? 1 : 0;
$gameinfo->is_glow = $userinfo->day_streak >= 200;

$previous_update = $gameinfo->updated ? strtotime($gameinfo->updated) : 0;
$gameinfo->updated = date('Y-m-d H:i:s');

$gameinfo_id = R::store($gameinfo);
if (!$gameinfo_id) {
	sendResponse(false, 1, "Не удалось обновить данные в базе данных");
}

$rmute_status = 0;
if ($userinfo->report_mute === -1) {
	$rmute_status = 2;
} elseif ($userinfo->report_mute > 0) {
	$rmute_status = 1;
}

$plus_time = UPDATEINFO_COOLDOWN;
if ((time() - $previous_update) <= UPDATEINFO_COOLDOWN) {
	$plus_time = time() - $previous_update;
}

$userinfo->tools_usage_time += $plus_time;
R::selectDatabase('arizona_auth');
R::store($userinfo);

$mainInfoArray = [
	"game" => [
		"nick" => $base_nick,
		"uid" => $gameinfo_id,
		"server" => $server_id,
		"on_vc" => $isVC
	],
	"userlist" => $userlist,
	"badges" => $badges,
	"repmute" => $rmute_status,
	"admins_data" => getAdminsSiteData($admins_server, $admins_users, $base_nick),
	"tech" => checkTechAnswers($base_nick, $server_id),
	"accept" => checkToolsAcceptCode($base_nick, $server_id),
	"report" => checkToolsAppealAnswers($userinfo->id),
	"message" => checkToolsDevMessage($userinfo->id),
	// "live_url" => "https://www.twitch.tv/elscripts"
];

if ($new_badge_notf !== null) {
	$mainInfoArray["notify"] = $new_badge_notf;
} else {
	$mainInfoArray["notify"] = checkToolsNotifications($userinfo, $server_id, $lvl);
}

$last_admins_update = @json_decode($server_info->admins, true)["update"]["time"] ?? 0;
if (time() - $last_admins_update >= 60) {
	if ($admins_server?->connected) {
		$modified = [];

		foreach ($admins_users as $admin) {
			if (array_key_exists($admin->nick, $admins)) {
				$info = $admins[$admin->nick];
				$gamerep = $info["lvl"] <= 4 ? $info["rep"] : 0;
				if ($admin->gamerep != $gamerep) {
					$admin->gamerep = $gamerep;
					$modified[] = $admin;
				}
			}
		}

		if (!empty($modified)) {
			R::selectDatabase("default");
			R::storeAll($modified);
		}
	}

	$server_info->admins = json_encode([
		"count" => $count,
		"update" => [
			"admin" => $nick,
			"time" => time()
		],
		"report" => $report,
		"data" => $admins
	], JSON_UNESCAPED_UNICODE | JSON_NUMERIC_CHECK);

	R::selectDatabase("arizona_auth");
	R::store($server_info);
}

sendResponse(true, 0, "Успешное обновление!", $mainInfoArray);
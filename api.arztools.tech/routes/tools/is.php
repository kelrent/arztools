<?php
$token = filter_input(INPUT_POST, 'token');
$nick = filter_input(INPUT_POST, 'nick');

if (!isset($token, $nick)) {
	sendResponse(false, 1, "Ошибка доступа");
} elseif (!isAuthTokenValid($token)) {
	sendResponse(false, 2, "Ошибка доступа");
} elseif (!is_string($nick) || strlen($nick) <= 0) {
	sendResponse(false, 3, "Указан пустой никнейм");
}

$nick = trim(mb_convert_encoding($nick, "utf-8", "windows-1251"));
$nick = preg_replace("/^\[\d{2}\]/", "", $nick);

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [ $token ]);
checkUserinfo($userinfo, true);

R::selectDatabase("arizona_tools");
$gameinfo = R::findOne("users", "nick = ? ORDER BY updated DESC;", [ $nick ]);
if (is_object($gameinfo)) {
	$platform = $gameinfo->on_mobile ? " Mobile" : "";
	$time_diff = time() - strtotime($gameinfo->updated);
	if ($time_diff < 120) {
		$answer = "Пользователь {$nick} {80FF80}сейчас в сети{DEF} с Arizona Tools{$platform}";
	} elseif ($time_diff < 604800) {
		$answer = "Пользователь {$nick} {FFFF80}недавно был в сети{DEF} с Arizona Tools{$platform}";
	} else {
		$answer = "Пользователь {$nick} {FFFF80}давно не был в сети{DEF} с Arizona Tools";
	}

	$color = null;
	if (array_key_exists($gameinfo->auth_id, TOOLS_USER_COLORS)) {
		$color = (string) TOOLS_USER_COLORS[$gameinfo->auth_id];
	}

	sendResponse(true, 0, $answer, [ 
		"status" => true,
		"online" => ($time_diff < 120),
		"server" => $gameinfo->server,
		"version" => $gameinfo->version,
		"mobile" => (bool) $gameinfo->on_mobile,
		"color" => $color
	]);
}

sendResponse(true, 0, "Игрок {$nick} {FF6060}не использует{DEF} Arizona Tools", [ "status" => false ]);
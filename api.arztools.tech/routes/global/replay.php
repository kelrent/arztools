<?php
set_time_limit(600);
ini_set('max_execution_time', 600);

$nick = filter_input(INPUT_GET, "nick", FILTER_DEFAULT);
$server = filter_input(INPUT_GET, "server", FILTER_VALIDATE_INT);

if (!$nick || !$server) {
	sendResponse(false, 400, "Переданы не все параметры", [
		"query" => ["nick" => $nick, "server" => $server]
	], JSON_DEFAULT_FLAGS, 400);
}

if ($server < 0 || $server >= 1000) {
    sendResponse(false, 400, "Номер сервера указан неверно", [
		"query" => ["nick" => $nick, "server" => $server]
	], JSON_DEFAULT_FLAGS, 400);
}

$cache_key = "api:replay:{$nick}:{$server}";
$cached_data = RedisCache::get($cache_key);

if ($cached_data !== null) {
    sendResponse(true, 0, "Данные успешно получены", $cached_data + [ "from_cache" => true ], JSON_DEFAULT_FLAGS, 200);
}

R::selectDatabase("arizona_tools");
$gameinfo = R::findOne("users", "nick = ? AND server = ? AND auth_id IS NOT NULL", [ $nick, $server ]);
if (!is_object($gameinfo)) {
    sendResponse(false, 404, "Пользователь не найден", [], JSON_DEFAULT_FLAGS, 404);
}

R::selectDatabase("arizona_auth");
$authinfo = R::findOne("users", "id = ?", [ $gameinfo->auth_id ]);

$date_start = "2025-01-01 00:00:00";
$date_end = "2025-12-31 23:59:59";
$reports_table = $server < 500 ? "reportsarizona" : "reportsrodina";

// Сколько пользователь ответил за год
R::selectDatabase("arizona_tools");
$reports = R::count(
    $reports_table, 
    "admin_nick = ? AND server = ? AND datetime BETWEEN ? AND ?", 
    [ $nick, $server, $date_start, $date_end ]
);

// Первый ответ на репорт в году
R::selectDatabase("arizona_tools");
$first_report = R::findOne(
    $reports_table, 
    "admin_nick = ? AND server = ? AND datetime BETWEEN ? AND ? ORDER BY id ASC", 
    [ $nick, $server, $date_start, $date_end ]
);

// Всего авторизаций в тулсе за год
R::selectDatabase("arizona_tools");
$logins = R::count(
    "logins", 
    "nick = ? AND server = ? AND datetime BETWEEN ? AND ?", 
    [ $nick, $server, $date_start, $date_end ]
);

// Первая авторизация в тулсе за год
R::selectDatabase("arizona_tools");
$first_login = R::findOne(
    "logins",
    "nick = ? AND server = ? AND datetime BETWEEN ? AND ? ORDER BY id ASC", 
    [ $nick, $server, $date_start, $date_end ]
);

$responseData = [
    "nick" => $nick,
    "server" => $server,
    "level" => $gameinfo->level,
    "hours" => intdiv($authinfo->tools_usage_time, 3600),
    "logins" => $logins,
    "reports" => $reports,
    "avg_reports_all" => 9999,
    "avg_logins_all" => 9999,
    "avg_hours_all" => 999,
    "total_server_reports" => 999999,
    "total_project_reports" => 9999999,
    "first_login" => !$first_login ? null : $first_login->datetime,
    "first_report" => !$first_report ? null : [
        "date" => $first_report->datetime,
        "player" => $first_report->player_nick,
        "question" => $first_report->question,
        "answer" => $first_report->answer
    ],
];

RedisCache::set($cache_key, $responseData, 86400);

sendResponse(true, 0, "Данные успешно получены", $responseData + [ "from_cache" => false ], JSON_DEFAULT_FLAGS, 200);
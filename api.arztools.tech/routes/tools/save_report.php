<?php
$params = validateParams([
    "token" => "string",
    "server" => "int",
    "admin" => "string",
    "player" => "string",
    "question" => "string",
    "answer" => "string|bool",
    "is_fast" => "bool",
    "timer" => "int"
], false);

if (!isAuthTokenValid($params->token)) {
    sendResponse(false, 1, "Доступ запрещён");
} elseif ($params->server < 0) {
    sendResponse(false, 2, "Доступ запрещён");
} elseif (!isSampNameValid($params->admin, $params->player)) {
    sendResponse(false, 3, "Доступ запрещён");
} elseif (empty(trim($params->question))) {
    sendResponse(false, 4, "Доступ запрещён");
} elseif ($params->answer !== false && empty(trim($params->answer))) {
    sendResponse(false, 5, "Доступ запрещён");
}

$base_nick = $params->admin;
$base_server = $params->server;
if (preg_match("/^\[(\d{2})\](.+)/", $params->admin, $matched)) {
    $base_server = (int) $matched[1];
    $base_nick = $matched[2];
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [ $params->token ]);
checkUserinfo($userinfo, false);

R::selectDatabase("arizona_tools");
$gameinfo = R::findOne("users", "auth_id = ? AND nick = ? AND server = ?", [ $userinfo->id, $base_nick, $base_server ]);
if (!is_object($gameinfo)) {
    sendResponse(false, 6, "Доступ запрещён");
}

if (isArizona()) {
    $new_report = R::dispense("reportsarizona");
} elseif (isRodina()) {
    $new_report = R::dispense("reportsrodina");
} else {
    sendResponse(false, 7, "Доступ запрещён");
}

// Custom Rules
switch ($params->answer) {
    case "Здравствуйте, нужное местоположение отмечено на вашей карте!":
        $params->is_fast = true;
        break;
    default:
        break;
}

$new_report->server = $params->server;
$new_report->auth_id = $userinfo->id;
$new_report->admin_nick = $params->admin;
$new_report->player_nick = $params->player;
$new_report->question = $params->question;
if (!$params->answer) {
    $new_report->answer = null;
    $new_report->is_skip = true;
} else {
    $new_report->answer = $params->answer;
    $new_report->is_skip = false;
}
$new_report->is_fast = $params->is_fast;
$new_report->timer = $params->timer;
$new_report->is_mobile = isMobile();
if (!R::store($new_report)) {
    sendResponse(false, 7, "Репорт не сохранён");
}
sendResponse(true, 0, "Репорт сохранён");
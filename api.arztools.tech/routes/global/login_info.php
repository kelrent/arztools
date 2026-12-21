<?php
$params = validateParams([
    "token" => "string",
    "nick" => "string",
    "server" => "int"
], true);

$access = [
    "331638453" => -1, // Александр Симонов
    "138330986" => [ 9, 16, 17, 21, 25, 26, 27, 102 ], // Алексей Бабенко
];

if (!isAuthTokenValid($params->token)) {
    sendResponse(false, 1, "Получен невалидный токен");
} elseif (!isSampNameValid($params->nick)) {
    sendResponse(false, 2, "Получен невалидный никнейм администратора");
} elseif ($params->server <= 0 || $params->server >= 1000) {
    sendResponse(false, 3, "Получен невалидный номер сервера");
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [$params->token]);
checkUserinfo($userinfo, false);

$access_user = @$access[$userinfo->vk_id] ?? [];
if ($access_user != -1 && !in_array($params->server, $access_user)) {
    sendResponse(false, 4, "Доступ запрещён");
}

requestLog("login_info", $userinfo->login);

R::selectDatabase("arizona_tools");
$gameinfo = R::findOne("users", "nick = ? AND server = ?", [ $params->nick, $params->server ]);
if (!is_object($gameinfo)) {
    return sendResponse(false, 5, "Пользователь не найден", [
        "nick" => $params->nick,
        "server" => $params->server
    ]);
}

R::selectDatabase('arizona_tools');
$logins = R::findAll('logins', 'nick = ? AND server = ?', [ $params->nick, $params->server ]);

$ips = [];
$serials = [];

$reg_ip = NULL;
$last_ip = NULL;
$reg_serial = NULL;
$last_serial = NULL;

if (count($logins) > 0) {
    foreach ($logins as $login) {
        if ($login->ip) {
            $ip_normalized = inet_ntop($login->ip);
            if ($ip_normalized !== false) {
                if ($reg_ip === NULL) {
                    $reg_ip = $ip_normalized;
                }
                $last_ip = $ip_normalized;
    
                if (!isset($ips[$ip_normalized])) {
                    $ips[$ip_normalized] = 0;
                }
                $ips[$ip_normalized]++;
            }
        }

        if ($login->serial) {
            if ($reg_serial === NULL) {
                $reg_serial = $login->serial;
            }
            $last_serial = $login->serial;

            if (!isset($serials[$login->serial])) {
                $serials[$login->serial] = 0;
            }
            $serials[$login->serial]++;
        }
    }
}

$data = [
    "nick" => $gameinfo->nick,
    "server" => $gameinfo->server,
    "login_time" => $gameinfo->updated,
    "reg_ip" => $reg_ip,
    "last_ip" => $last_ip,
    "reg_serial" => $reg_serial,
    "last_serial" => $last_serial,
    "ips" => $ips,
    "serials" => $serials
];

sendResponse(true, 0, "Регистрационные данные игрока получены", $data);
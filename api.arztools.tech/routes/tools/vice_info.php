<?php
$params = validateParams([
    "token" => "string",
    "server" => "int",
    "nick" => "string"
], false);

if (!isAuthTokenValid($params->token)) {
    sendResponse(false, 1, "Доступ запрещён");
} elseif ($params->server < 0) {
    sendResponse(false, 2, "Доступ запрещён");
} elseif (!isSampNameValid($params->nick)) {
    sendResponse(false, 3, "Доступ запрещён");
}

$base_nick = $params->nick;
$base_server = $params->server;
if (preg_match("/^\[(\d{2})\](.+)/", $params->nick, $matched)) {
    $base_server = (int) $matched[1];
    $base_nick = $matched[2];
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [ $params->token ]);
checkUserinfo($userinfo, false);

R::selectDatabase("arizona_tools");
$gameinfo = R::findOne("users", "auth_id = ? AND nick = ? AND server = ? AND updated >= NOW() - INTERVAL 5 MINUTE", [ $userinfo->id, $base_nick, $base_server ]);
if (!is_object($gameinfo)) {
    sendResponse(false, 4, "Доступ запрещён");
}

R::selectDatabase("arizona_auth");
$viceinfo = R::findOne("servers", "number = ?", [ 1000 ]);
if (!is_object($viceinfo)) {
    sendResponse(false, 5, "Не удалось получить информацию о сервере, попробуйте позже..");    
}

$admins = json_decode($viceinfo->admins, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    sendResponse(false, 6, "Не удалось получить информацию о сервере, попробуйте позже..");
}

$data = [
    "admins" => [],
    "online" => 0,
    "report" => 0,
    "updated" => time() - $admins["update"]["time"]
];

if ($data["updated"] <= 300000) {
    foreach ($admins["data"] as $nick => $admin) {
        if ($admin["lvl"] >= 5) {
            continue;
        }

        array_push($data["admins"], [
            "nick" => (string) $admin["nick"],
            "lvl" => (int) $admin["lvl"],
            "afk" => (int) $admin["afk"]
        ]);
    }

    usort($data["admins"], function($a, $b): int {
        return $b['lvl'] <=> $a['lvl'];
    });
    
    $data["online"] = (int) $admins["count"];
    $data["report"] = (int) $admins["report"];
}

sendResponse(true, 0, "Информация получена", $data);
<?php
$token = extractBearerToken();
if (!isAuthTokenValid($token)) {
    sendResponse(false, 1, "Ключ авторизации указан неверно либо не указан вовсе", [], JSON_DEFAULT_FLAGS, 401);
}

$server_id = filter_input(INPUT_POST, "server", FILTER_VALIDATE_INT);
if ($server_id !== null && ($server_id === false || $server_id < 0 || $server_id >= 1000)) {
    sendResponse(false, 2, "Номер сервера указан неверно", [], JSON_DEFAULT_FLAGS, 400);
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [$token]);
checkUserinfo($userinfo, false, true);
requestLog("admins_users", $userinfo->login);

R::selectDatabase("default");
$admininfo = R::findOne("users", "vkid = ?", [$userinfo->vk_id]);
checkAdmininfo($admininfo, 1);

if (!is_numeric($server_id)) {
    $server_id = $admininfo->server;
} elseif ($server_id != $admininfo->server && $admininfo->access < 8) {
    sendResponse(false, 2, "Недостаточно прав", [], JSON_DEFAULT_FLAGS, 403);
}

R::selectDatabase("default");
$admins = R::findAll("users", "server = ? AND access > 0 AND accept = 1", [$server_id]);
if (count($admins) <= 0) {
    sendResponse(false, 3, "Информация не получена, проверьте правильность номера сервера", [], JSON_DEFAULT_FLAGS, 400);
}

$data = [];
foreach ($admins as $admin) {
    $a = [];

    $a["id"] = $admin->id;
    $a["nick"] = trim($admin->nick);
    $a["server"] = $admin->server;
    $a["level"] = $admin->lvl;
    $a["access"] = $admin->access;
    $a["vk"] = ["id" => $admin->vkid, "name" => trim($admin->vkname)];
    $a["post"] = trim($admin->post);
    $a["prefix"] = trim($admin->prefix);
    $a["assigned"] = date("d.m.Y", $admin->dateassign);
    $a["promoted"] = date("d.m.Y", $admin->promoted);
    $a["game_rep"] = $admin->gamerep;
    $a["plus_rep"] = $admin->plusrep;
    $a["reprimands"] = $admin->reprimands;
    $a["warns"] = $admin->warns;
    $a["claims"] = $admin->jb;
    $a["forum_id"] = extractForumMemberId($admin->forum);
    $a["discord"] = extractDiscordUsername($admin->discord);
    $a["country"] = capitalize(trim($admin->country));
    $a["city"] = capitalize(trim($admin->city));
    $a["birthday"] = date("d.m.Y", $admin->birthdate);
    $a["assign_type"] = match ($admin->destination) {
        "Лидерка" => "leader",
        "Обзвон" => "meeting",
        "Восстановление" => "recovery",
        "Перевод" => "transfer",
        "Судья" => "judge",
        default => "unknown"
    };
    $a["inactive_lvl"] = $admin->nowinactive;
    $a["inactive_all"] = $admin->inactive;
    $a["note"] = trim($admin->note);

    array_push($data, $a);
}

sendResponse(true, 0, "Информация о пользователях сервера (№{$server_id}) получена", $data, JSON_DEFAULT_FLAGS, 200);
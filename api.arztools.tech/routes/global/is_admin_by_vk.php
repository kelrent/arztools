<?php
$params = validateParams([
    "token" => "string",
    "vk" => "int",
    "lvl" => "int"
], true);

if (!isAuthTokenValid($params->token)) {
    sendResponse(false, 1, "Получен невалидный токен");
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [$params->token]);
checkUserinfo($userinfo, false);

requestLog("login_info", $userinfo->login);

R::selectDatabase("arizona_auth");
$result_auth = R::findOne("users", "vk_id = ?", [$params->vk]);
if (!is_object($result_auth)) {
    return sendResponse(false, 2, "Пользователь не найден");
}

R::selectDatabase('arizona_tools');
$result_game = R::findOne('users', 'auth_id = ? AND level = ? ORDER BY updated DESC', [$result_auth->id, $params->lvl]);
if (!is_object($result_game)) {
    return sendResponse(false, 3, "Пользователь не найден");
}

sendResponse(true, 0, "Пользователь найден", [
    "vk_id" => $result_auth->vk_id,
    "auth_id" => $result_auth->id,
    "nick" => $result_game->nick,
    "server" => $result_game->server,
    "level" => $result_game->level,
    "last_login" => $result_game->updated
]);
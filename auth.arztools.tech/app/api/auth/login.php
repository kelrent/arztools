<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
if (!isset($DB)) arz_post_exit('Не удалось обнаружить соединение с базой данных');

$query = "SELECT `login`, `id`, `password` FROM `users` WHERE `login` = :login AND `password` = :password";

$params = [ 
    ':login' => $_POST['login'],
    ':password' => md5($_POST['password'])
];

$stmt = $DB->prepare($query);
$stmt->execute($params);

$check_user = $stmt->fetchAll(PDO::FETCH_ASSOC);

if (!isset($check_user[0])) exit('Неверное имя пользователя или пароль!');

$protect = ProtectString($check_user[0]['password']);

$jwt = jwt_encode($check_user[0]['id'], $check_user[0]['login'], $protect);

saveSession($DB, $check_user[0]['id'], $jwt, $_SERVER['HTTP_USER_AGENT'], getIpAddress());

setcookie("jwt", $jwt, time() + (86400 * 7), "/", "." . ARZ_DOMAIN . "." . ARZ_ZONE, false, true);

arz_post_exit('ok');
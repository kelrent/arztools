<?php

$query = "SELECT * FROM `arizona_tools`.`users` WHERE `id` = ?";
$stmt = $DB->prepare($query);
$stmt->execute([$_POST['id']]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user) {
    arz_post_exit('Пользователь с ID ' . $_POST['id'] . ' не найден в БД Arizona Tools');
}

if ($user['auth_id'] != $_USER_ID['id']) {
    if (!$_USER_ID['is_staff']) {
        arz_post_exit('Ой... Кажется, Вы не можете отвязывать чужие аккаунты');
    }
}

createAction($DB, 'unlinked_tools', [
    'user' => $_USER_ID['id'],
    'admin' => null,
    'data' => [
        'nick' => $user['nick'],
        'game_server' => $user['server']
    ]
], 'auth', $user['auth_id']);

$query = "UPDATE arizona_tools.users SET auth_id = NULL WHERE id = ?";
$stmt = $DB->prepare($query);
$stmt->execute([$_POST['id']]);

arz_post_exit('ok');
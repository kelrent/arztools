<?php

if (!isset($DB)) arz_post_exit('Не удалось обнаружить соединение с базой данных');

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

if (!isset($_SESSION['vk_data']) || !isset($_SESSION['discord_data'])) {
    arz_post_exit('Необходимо подключить обе социальные сети для завершения регистрации');
}

$validation_errors = validateRegistrationData($_POST['login'], $_POST['password']);
if (!empty($validation_errors)) {
    arz_post_exit(implode('. ', $validation_errors));
}

$query = "SELECT * FROM `users` WHERE `login` = :login";

$params = [ 
    ':login' => $_POST['login'],
];

$stmt = $DB->prepare($query);
$stmt->execute($params);

$check_user = $stmt->fetchAll(PDO::FETCH_ASSOC);

if (isset($check_user[0])) {
    if ($check_user[0]['login'] == $_POST['login']) arz_post_exit('Пользователь с таким логином уже зарегистрирован!');
}

$vk_data = $_SESSION['vk_data'];
$discord_data = $_SESSION['discord_data'];

$social_errors = checkSocialNetworkAvailability($DB, $vk_data['id'], $discord_data['id']);
if (!empty($social_errors)) {
    arz_post_exit(implode('. ', $social_errors));
}

$new_code = generateRandomKey();

$query = "INSERT INTO `users` (`login`, `password`, `token`, `vk_id`, `vk_name`, `ds_id`, `ds_name`) VALUES (:login, :password, :code, :vk_id, :vk_name, :ds_id, :ds_name)";

$params = [ 
    ':login' => $_POST['login'],
    ':password' => md5($_POST['password']),
    ':code' => $new_code,
    ':vk_id' => $vk_data['id'],
    ':vk_name' => $vk_data['name'],
    ':ds_id' => $discord_data['id'],
    ':ds_name' => $discord_data['name']
];

$stmt = $DB->prepare($query);
$stmt->execute($params);

$params = [ 
    ':login' => $_POST['login'],
];

$query = "SELECT id, login, password FROM users WHERE login = :login";

$stmt = $DB->prepare($query);
$stmt->execute($params);

$usr = $stmt->fetchAll(PDO::FETCH_ASSOC);

$protect = ProtectString($usr[0]['password']);

$jwt = jwt_encode($usr[0]['id'], $usr[0]['login'], $protect);

saveSession($DB, $usr[0]['id'], $jwt, $_SERVER['HTTP_USER_AGENT'], getIpAddress());
setcookie("jwt", $jwt, time() + (86400 * 7), "/", "." . ARZ_DOMAIN . "." . ARZ_ZONE, false, true);

if (!empty($vk_data['photo'])) {
    cacheUserAvatar($vk_data['photo'], $usr[0]['id']);
}

createAction($DB, 'create_account', [ 
    'user' => $usr[0]['id'],
    'admin' => null,
    'data' => [ 
        'login' => $usr[0]['login'],
        'token' => $new_code,
        'vk_id' => $vk_data['id'],
        'discord_id' => $discord_data['id']
    ]
], 'auth', $usr[0]['id']);

createAction($DB, 'generate_key', [ 
    'user' => $usr[0]['id'],
    'admin' => null,
    'data' => [ 
        'old' => null,
        'new' => $new_code
    ]
], 'auth', $usr[0]['id']);

createAction($DB, 'vk_connection', [ 
    'user' => $usr[0]['id'],
    'admin' => null,
    'data' => [ 
        'old_id' => null,
        'new_id' => $vk_data['id']
    ]
], 'auth', $usr[0]['id']);

createAction($DB, 'discord_connection', [ 
    'user' => $usr[0]['id'],
    'admin' => null,
    'data' => [ 
        'old_id' => null,
        'old_tag' => null,
        'new_id' => $discord_data['id'],
        'new_tag' => $discord_data['name']
    ]
], 'auth', $usr[0]['id']);

unset($_SESSION['vk_data']);
unset($_SESSION['discord_data']);
unset($_SESSION['registration_data']);

arz_post_exit('ok');

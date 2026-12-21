<?php

if (!isset($DB)) arz_post_exit('Не удалось обнаружить соединение с Базой Данных');
if (!$_USER_ID) arz_post_exit('Пользователь не найден в Базе Данных');

$old_key = $_USER_ID['token'];
$user = $_SESSION['id'];

$min_ago = date('Y-m-d H:i:s', strtotime('-1 minute'));

$query = "SELECT * FROM `arizona_auth`.`actions` WHERE `time` > ? AND `auth` = ? AND `type` = ?";
$stmt = $DB->prepare($query);
$stmt->execute([ $min_ago, $user, 'generate_key' ]);
$array = $stmt->fetch(PDO::FETCH_ASSOC);

if ($array && !$_USER_ID['is_staff']) {
    arz_post_exit('Изменять код можно раз в минуту');
}

$new_code = generateRandomKey();

$query = "UPDATE `arizona_auth`.`users` SET `token` = :code WHERE `id` = :id";

$params = [ 
    ':code' => $new_code,
    ':id' => $user,
];

$stmt = $DB->prepare($query);
$stmt->execute($params);

$query = "UPDATE `arizona_tools`.`users` SET `auth_id` = null WHERE `auth_id` = :id";
$params = [ 
    ':id' => $user
];
$stmt = $DB->prepare($query);
$stmt->execute($params);

createAction($DB, 'generate_key', [ 
    'user' => $user,
    'admin' => $_USER_ID['id'],
    'data' => [ 
        'old' => $old_key,
        'new' => $new_code
    ]
], 'auth');

arz_post_exit('ok');
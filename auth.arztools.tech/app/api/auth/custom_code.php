<?php

if (!isset($DB)) arz_post_exit('Не удалось обнаружить соединение с Базой Данных');
if (!$_USER_ID) arz_post_exit('Пользователь не найден в Базе Данных');

$user = $_POST['user'];
$code = $_POST['code'];

if (mb_strlen($code) != 20) arz_post_exit('Длина кода должна составлять 20 символов');

$query = "SELECT * FROM `arizona_auth`.`users` WHERE `id` = ?";
$stmt = $DB->prepare($query);
$stmt->execute([ $user ]);
$_FIND = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$_FIND) arz_post_exit('Пользователь №' . $user . ' не найден в Базе Данных');

$query = "SELECT * FROM `arizona_auth`.`users` WHERE `token` = ?";
$stmt = $DB->prepare($query);
$stmt->execute([ $code ]);
$array = $stmt->fetch(PDO::FETCH_ASSOC);

if ($array) arz_post_exit('Данный ключ привязан к пользователю №' . $array['id']);

$query = "UPDATE `arizona_auth`.`users` SET `token` = :code WHERE `id` = :id";

$params = [ 
    ':code' => $code,
    ':id' => $user,
];

$stmt = $DB->prepare($query);
$stmt->execute($params);

createAction($DB, 'custom_code', [ 
    'user' => $user,
    'admin' => $_USER_ID['id'],
    'data' => [ 
        'old' => $_FIND['token'],
        'new' => $code
    ]
], 'auth');

arz_post_exit('ok');

<?php
if (!isset($DB)) arz_post_exit('Не удалось обнаружить соединение с базой данных');

if (!$_USER_ID) arz_post_exit('Ошибка авторизации, попробуйте позже...');
$change = false;

if (!$_USER_ID['login']) {
    $change = true;
}

if (str_contains($_POST['login'], ' ')) arz_post_exit('Нельзя использовать пробелы в логине');
if (!preg_match('/^[a-zA-Z0-9_.]{3,32}$/', $_POST['login'])) {
    arz_post_exit('Логин должен состоять из английских букв, цифр и символа нижнего подчеркивания');
}

if ($_USER_ID['login'] && $_USER_ID['login'] != $_POST['login']) {
    arz_post_exit('Невозможно изменить никнейм самостоятельно, обратитесь в техническую поддержку');
}

if ($_USER_ID['password'] != 0 && !$change) {
    if ($_USER_ID['password'] == md5($_POST['password'])) {
        arz_post_exit('Невозможно изменить пароль, обратитесь в техническую поддержку');
    }
}

if (!$_USER_ID['login']) {
    $query = "SELECT * FROM `users` WHERE `login` = :login";

    $params = [ 
        ':login' => $_POST['login'],
    ];

    $stmt = $DB->prepare($query);
    $stmt->execute($params);

    $check_login = $stmt->fetchAll(PDO::FETCH_ASSOC);

    if (isset($check_login[0])) {
        if ($check_login[0]['login'] == $_POST['login']) arz_post_exit('Пользователь с таким логином уже зарегистрирован!');
    }
}

$query = "SELECT * FROM `users` WHERE `id` = :id";
$params = [ 
    ':id' => $_USER_ID['id'],
];

$stmt = $DB->prepare($query);
$stmt->execute($params);
$check_user = $stmt->fetchAll(PDO::FETCH_ASSOC);

if (!isset($check_user[0])) arz_post_exit('Не удалось найти аккаунт в Базе Данных');


$new_password = md5($_POST['password']);
if ($new_password == $check_user[0]['password'] && !$change) arz_post_exit('Пароль, установленный на аккаунте совпадает с новым.');

$query = "UPDATE `users` SET `password` = :password, `login` = :login WHERE `id` = :id";

$params = [ 
    ':password' => $new_password,
    ':login' => $_POST['login'],
    ':id' => $check_user[0]['id'],
];

$stmt = $DB->prepare($query);
$stmt->execute($params);

$protect = ProtectString($new_password);

$jwt = jwt_encode($check_user[0]['id'], $check_user[0]['login'], $protect);

createAction($DB, 'edit_password', [ 
    'user' => $check_user[0]['id'],
    'admin' => null,
    'data' => []
], 'auth');

if ($_USER_ID['login'] != $_POST['login']) {
    createAction($DB, 'edit_login', [ 
        'user' => $check_user[0]['id'],
        'admin' => null,
        'data' => [ 
            'old' => $_USER_ID['login'],
            'new' => $_POST['login']
        ]
    ], 'auth');
}

arz_session_unset($DB);
arz_post_exit('ok');

?>
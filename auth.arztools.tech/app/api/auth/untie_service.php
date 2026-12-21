<?php
$input = filter_input_array(INPUT_POST, [
    'profile' => FILTER_VALIDATE_INT,
    'type' => FILTER_DEFAULT
]);

if (!$input) {
    arz_post_exit('Ошибка выполнения действия! #0');
}

extract($input);

if (!isset($profile, $type)) {
    arz_post_exit('Ошибка выполнения действия! #1');
}

if ((int) $profile !== (int) $_USER_ID['id'] && !$_USER_ID['is_staff']) {
    arz_post_exit('Вам недоступно это действие!');
}

switch ($type) {
    case "vk":
        $query = "UPDATE arizona_auth.users SET vk_id = NULL, vk_name = NULL WHERE id = ?";
        break;
    case "discord":
        $query = "UPDATE arizona_auth.users SET ds_id = NULL, ds_name = NULL WHERE id = ?";
        break;
    default:
        arz_post_exit('Ошибка выполнения действия! #2 ' . $type);
}

$stmt = $DB->prepare($query);
$stmt->execute([$profile]);

createAction($DB, 'untie_service', [
    'user' => $profile,
    'admin' => $_USER_ID['id'],
    'data' => [
        'type' => $type
    ]
], 'auth', $profile);

arz_post_exit('ok');

<?php
$input = filter_input_array(INPUT_POST, [
    'id' => FILTER_VALIDATE_INT
]);

if (!$input) {
    arz_post_exit('Не переданы необходимые параметры');
}

extract($input);

if (!isset($id) || empty($id)) {
    arz_post_exit('Не указан ID аккаунта');
}

$stmt = $DB->prepare("SELECT * FROM arizona_auth.users WHERE id = ?");
$stmt->execute([$id]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user) {
    arz_post_exit('Пользователь не найден!');
}

if ($user['id'] !== $id && !$_USER_ID['is_staff']) {
    arz_post_exit('Вы не можете деактивировать этот аккаунт!');
}

try {
    $DB->beginTransaction();

    $stmt = $DB->prepare("UPDATE arizona_auth.users SET ban_until = -1, ban_reason = 'Аккаунт деактивирован', vk_id = NULL, vk_name = NULL, ds_id = NULL, ds_name = NULL WHERE id = ?");
    $stmt->execute([$id]);

    $stmt = $DB->prepare("UPDATE arizona_tools.users SET auth_id = NULL WHERE auth_id = ?");
    $stmt->execute([$id]);

    createAction($DB, 'deactivate_account', [
        'user' => $id,
        'admin' => $_USER_ID['id'],
        'data' => [
            "vk" => $user['vk_id'],
            "ds" => $user['ds_id']
        ]
    ], 'auth', $id);

    $DB->commit();
    arz_post_exit('ok');
} catch (Exception $e) {
    $DB->rollBack();
    arz_post_exit('Произошла ошибка при деактивации аккаунта');
}

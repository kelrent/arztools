<?php
if ($_POST['user'] != $_USER_ID['id']) {
    if (!$_USER_ID['is_staff']) {
        arz_post_exit('Ваш уровень доступа не позволяет смотреть чужие ключи');
    }

    $query = "SELECT * FROM `arizona_auth`.`users` WHERE `id` = ?";
    $stmt = $DB->prepare($query);
    $stmt->execute([ $_POST['user'] ]);
    $array = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$array) {
        arz_post_exit('Пользователь с №' . $_POST['user'] . ' не найден в Базе Данных');
    }

    if ($array['token']) {
        arz_post_exit($array['token']);
    }
    arz_post_exit('Не найдено кода');
}

if ($_USER_ID['token']) {
    arz_post_exit($_USER_ID['token']);
}
arz_post_exit('Не найдено кода');

?>
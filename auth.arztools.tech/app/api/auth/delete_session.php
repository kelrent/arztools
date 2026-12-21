<?php

$user = @$_GET['user'] ?? $_USER_ID['id'];
if ($_USER_ID['id'] != $user) {
    if (!$_USER_ID['is_staff']) {
        arz_post_exit('Кажется, это не ваша сессия');
    }
}

$query = "SELECT * FROM `arizona_auth`.`sessions` WHERE `id` = ?";
$stmt = $DB->prepare($query);
$stmt->execute([ $_POST['id'] ]);
$action = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$action) {
    arz_post_exit('Действие с ID ' . $_POST['id'] . ' не найдено в БД Arizona Auth');
}

$this_session = $action['token'] == $_COOKIE['jwt'];

if ($this_session) {
    arz_post_exit('Вы не можете удалить активную сессию');
}

$query = "DELETE FROM `arizona_auth`.`sessions` WHERE id = ?";
$stmt = $DB->prepare($query);
$stmt->execute([ $_POST['id'] ]);

arz_post_exit('ok');

?>
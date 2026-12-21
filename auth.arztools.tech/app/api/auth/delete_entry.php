<?php
$query = "SELECT * FROM `arizona_auth`.`actions` WHERE `id` = ?";
$stmt = $DB->prepare($query);
$stmt->execute([ $_POST['id'] ]);
$action = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$action) {
    arz_post_exit('Действие с ID ' . $_POST['id'] . ' не найдено в БД Arizona Auth');
}

if (!$_USER_ID['is_staff']) {
    arz_post_exit('Oops... У вас недостаточно прав для удаления этого действия.');
}

$query = "DELETE FROM `arizona_auth`.`actions` WHERE id = ?";
$stmt = $DB->prepare($query);
$stmt->execute([ $_POST['id'] ]);

arz_post_exit('ok');
?>
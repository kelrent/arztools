<?php
if (!$_USER_ID) arz_post_exit('Упс... кажется, Вы не авторизованы.');
if (!@$_GET['type']) {
    arz_post_exit('Опачки... кажется, такая табличка не найдена');
}

$url_to_file = __DIR__ . '/tables/' . $_GET['type'] . '.php';
if (file_exists($url_to_file)) {
    arz_post_exit(require $url_to_file);
}
arz_post_exit('Ой-ой, нам не удалось подгрузить эту таблицу....');
?>
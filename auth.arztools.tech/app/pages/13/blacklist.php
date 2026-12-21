<?php
// Устанавливаем файл по умолчанию
$contentFile = __DIR__ . '/blacklist/start.php';

if (isset($_GET['id']) && is_numeric($_GET['id'])) {
    $contentFile = __DIR__ . '/blacklist/overview.php';
}
elseif (isset($_GET['project']) || isset($_GET['server']) || isset($_GET['admin'])) {
    $contentFile = __DIR__ . '/blacklist/list.php';
}

require(__DIR__ . '/blacklist/layout.php');
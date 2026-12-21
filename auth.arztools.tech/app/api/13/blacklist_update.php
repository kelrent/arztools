<?php

$stmt = $_SITE_BD->prepare("SELECT * FROM `blacklist` WHERE `id` = :id LIMIT 1");
$stmt->execute([ ':id' => $_POST['id'] ]);
$blacklistInfo = $stmt->fetch(PDO::FETCH_ASSOC);

if(!$blacklistInfo) {
    arz_post_exit("Информация по данному черному списку не найдена");
}

if($_USER['access'] < 5) {
    if($_USER['server_id'] != $_POST['server'] || $_USER['server_id'] != $blacklistInfo['server']) {
        arz_post_exit("Вы можете редактировать только ЧС своего сервера.");
    }
}


if(
    $_POST['type'] == $blacklistInfo['type'] &&
    $_POST['nickname'] == $blacklistInfo['nickname'] &&
    $_POST['server'] == $blacklistInfo['server'] &&
    $_POST['id_acc'] == $blacklistInfo['id_acc'] &&
    $_POST['reason'] == $blacklistInfo['reason'] &&
    $_POST['description'] == $blacklistInfo['description'] &&
    $_POST['vk'] == $blacklistInfo['vk'] &&
    $_POST['discord'] == $blacklistInfo['discord'] &&
    $_POST['telegram'] == $blacklistInfo['telegram']
) {
    arz_post_exit("Все данные совпадают с текущими...");
}

$query = "UPDATE `blacklist` SET
    `type` = :type,
    `status` = :status,
    `nickname` = :nickname,
    `id_acc` = :id_acc,
    `server` = :server,
    `reason` = :reason,
    `description` = :description,
    `ip` = :ip,
    `vk` = :vk,
    `discord` = :discord,
    `telegram` = :telegram
WHERE `id` = :id
LIMIT 1";

$params = [ 
    ':status' => "ACTIVE",
    ':type' => strtoupper($_POST['type']),
    ':nickname' => $_POST['nickname'],
    ':id_acc' => $_POST['id_acc'], 
    ':server' => $_POST['server'],
    ':reason' => $_POST['reason'],
    ':description' => $_POST['description'],
    ':ip' => $_POST['ip'],
    ':vk' => @$_POST['vk'],
    ':id' => $blacklistInfo['id'],
    ':telegram' => @$_POST['telegram'],
    ':discord' => @$_POST['discord']
];

$stmt = $_SITE_BD->prepare($query);
$stmt->execute($params);

$query = "INSERT INTO `blacklist_log` (`created_by`, `blacklist`, `action`, `data`)
        VALUES (:created, :id, :action, :data)";

$params = [ 
    ':created' => $_USER['vk_id'],
    ':action' => "EDIT",
    ':id' => $blacklistInfo['id'],
    ':data' => json_encode($blacklistInfo)
];

$stmt = $_SITE_BD->prepare($query);
$stmt->execute($params);

arz_post_exit('ok');

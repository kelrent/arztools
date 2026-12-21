<?php
    if($_USER['access'] < 5) {
        if($_USER['server_id'] != $_POST['server']) {
            arz_post_exit("Вы можете добавлять только в ЧС своего сервера.");
        }
    }

    $stmt = $_SITE_BD->prepare("SELECT * FROM `blacklist` WHERE `id_acc` = :id AND `server` = :server AND `type` = :type AND `status` = :status LIMIT 1");
    $stmt->execute([ 
        ':id' => $_POST['id'],
        ':server' => $_POST['server'],
        ':status' => "ACTIVE",
        ':type' => strtoupper($_POST['type'])
    ]);

    $haveBlacklist = $stmt->fetch(PDO::FETCH_LAZY);

    if($haveBlacklist) {
        arz_post_exit("Пользователь уже занесён в ЧС, номер дела - " . $haveBlacklist['id']);
    }

    $query = "INSERT INTO `blacklist` (`created_by`, `type`, `status`, `nickname`, `id_acc`, `server`, `reason`, `description`, `ip`, `vk`, `discord`, `telegram`)
            VALUES (:created, :type, :status, :nickname, :id_acc, :server, :reason, :description, :ip, :vk, :discord, :telegram)";

    $params = [ 
        ':created' => $_USER['vk_id'],
        ':status' => "ACTIVE",
        ':type' => strtoupper($_POST['type']),
        ':nickname' => $_POST['nickname'],
        ':id_acc' => $_POST['id'],
        ':server' => $_POST['server'],
        ':reason' => $_POST['reason'],
        ':description' => $_POST['description'],
        ':ip' => $_POST['ip'],
        ':vk' => @$_POST['vk'],
        ':telegram' => @$_POST['telegram'],
        ':discord' => @$_POST['discord']
    ];

    $stmt = $_SITE_BD->prepare($query);
    $stmt->execute($params);

    $insertedId = $_SITE_BD->lastInsertId();

    $stmt = $_SITE_BD->prepare("SELECT * FROM `blacklist` WHERE `id` = :id");
    $stmt->execute([':id' => $insertedId]);
    $insertedRow = $stmt->fetch(PDO::FETCH_ASSOC);


    $query = "INSERT INTO `blacklist_log` (`created_by`, `blacklist`, `action`, `data`)
            VALUES (:created, :id, :action, :data)";

    $params = [ 
        ':created' => $_USER['vk_id'],
        ':action' => "CREATE",
        ':id' => $insertedId,
        ':data' => json_encode($insertedRow)
    ];

    $stmt = $_SITE_BD->prepare($query);
    $stmt->execute($params);

    arz_post_exit('ok');

?>
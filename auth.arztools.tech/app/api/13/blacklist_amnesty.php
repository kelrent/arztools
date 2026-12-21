<?php 

            ini_set('error_reporting', E_ALL);
            ini_set('display_errors', 1);
            ini_set('display_startup_errors', 1);

    $stmt = $_SITE_BD->prepare("SELECT * FROM `blacklist` WHERE `id` = :id LIMIT 1");
    $stmt->execute([ ':id' => $_POST['id'] ]);
    $blacklistInfo = $stmt->fetch(PDO::FETCH_ASSOC);

    if(!$blacklistInfo){
        arz_post_exit("ЧС не найден.");
    }

    if($_USER['access'] < 5) {
        if($_USER['server_id'] != $_POST['server']) {
            arz_post_exit("Вы можете амнистировать только ЧС своего сервера.");
        }
    }

    if($blacklistInfo['status'] != "ACTIVE") {
        arz_post_exit("Данный ЧС уже амнистирован");
    }

    $query = "UPDATE `blacklist` SET
        `status` = :status
    WHERE `id` = :id
    LIMIT 1";

    $params = [ 
        ':status' => "DELETE",
        ':id' => $blacklistInfo['id'],
    ];

    $stmt = $_SITE_BD->prepare($query);
    $stmt->execute($params);

    $query = "INSERT INTO `blacklist_log` (`created_by`, `blacklist`, `action`, `data`)
            VALUES (:created, :id, :action, :data)";

    $params = [ 
        ':created' => $_USER['vk_id'],
        ':action' => "DELETE",
        ':id' => $blacklistInfo['id'],
        ':data' => json_encode($blacklistInfo)
    ];

    $stmt = $_SITE_BD->prepare($query);
    $stmt->execute($params);

    arz_post_exit('ok');


?>
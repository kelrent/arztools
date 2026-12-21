<?php

    $stmt = $_SITE_BD->prepare("
    SELECT 
        b.*, 
        s.name AS server_name, 
        a.nickname AS admin_nick
    FROM 
        `blacklist_log` b
    LEFT JOIN 
        `servers` s ON JSON_UNQUOTE(JSON_EXTRACT(b.data, '$.server')) = s.number
    LEFT JOIN 
        `admins` a ON JSON_UNQUOTE(JSON_EXTRACT(b.data, '$.created_by')) = a.vk_id
    ");

    $stmt->execute();

    $getInfo = $stmt->fetchAll(PDO::FETCH_ASSOC);

    if(!$getInfo) {
      arz_post_exit("Не найдено действия в БД...");
    }

    $info = json_decode($getInfo['data'], true);


    
$array = [];

echo json_encode($info);
exit;


foreach($list as $info) {
  $array[] = [
    "id" => $info['id'],
    "type" => ($info['type'] == "PROJECT" ? "ЧСП" : ($info['type'] == "SERVER" ? "ЧСС" : "ЧСА")),
    "nickname" => $info['nickname'],
    "account_id" => $info['id_acc'],
    "server" => $info['server_name'],
    "reason" => $info['reason'],
    "vk" => "https://vk.ru/id" . $info['vk'],
    "discord" => $info['discord'],
    "date" => $info['created_at'],
    "link" => "/blacklist?id=" . $info['id']
  ];
}

echo json_encode(['data' => $array], JSON_UNESCAPED_UNICODE);
exit;
?>
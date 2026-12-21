<?php
header('Content-Type: application/json; charset=utf-8');

$stmt = $_SITE_BD->prepare("
  SELECT 
    b.*, 
    s.name AS server_name
  FROM 
    `blacklist` b
  LEFT JOIN 
    `servers` s 
  ON 
    b.server = s.number
  WHERE 
    b.type = ?
");
$stmt->execute([$_POST['type']]);
$list = $stmt->fetchAll();

$array = [];


foreach($list as $info) {
  $array[] = [
    "id" => $info['id'],
    "amnesty" => ($info['status'] != "ACTIVE" ? true : false),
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

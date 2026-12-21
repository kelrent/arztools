<?php
date_default_timezone_set("UTC");

$token = filter_input(INPUT_POST, 'token');
$ip = filter_input(INPUT_POST, 'ip', FILTER_VALIDATE_IP);

if (!isset($token, $ip)) {
	sendResponse(false, 1, "Ошибка доступа");
} elseif (!isAuthTokenValid($token)) {
	sendResponse(false, 2, "Ошибка доступа");
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [ $token ]);
checkUserinfo($userinfo, true);

$ip_info = checkIP($ip, [ "status", "offset" ], "ru");
if ($ip_info["status"] === "success") {
	sendResponse(true, 0, "Данные о местном времени успешно получены", [ 
		"utc" => intdiv($ip_info["offset"], 3600),
		"unix" => time() + $ip_info["offset"]
	]);
}
sendResponse(false, 3, "Не удаётся получить данные о местоположении этого игрока");
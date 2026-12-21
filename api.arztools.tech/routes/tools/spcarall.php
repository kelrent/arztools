<?php
$token = filter_input(INPUT_POST, 'token');
$server_id = filter_input(INPUT_POST, 'server', FILTER_VALIDATE_INT);
$type = filter_input(INPUT_POST, 'type');

if (!isset($token, $server_id, $type)) {
	sendResponse(false, 1, "Ошибка доступа");
} elseif (!isAuthTokenValid($token)) {
	sendResponse(false, 2, "Ошибка доступа");
} elseif (!in_array($type, [ "get", "update" ])) {
	sendResponse(false, 3, "Ошибка доступа");
} elseif (!is_numeric($server_id) || $server_id < 0) {
	sendResponse(false, 4, "Ошибка доступа");
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [ $token ]);
checkUserinfo($userinfo, true);

R::selectDatabase("arizona_auth");
$serverinfo = R::findOne("servers", "number = ?", [ $server_id ]);
if (!is_object($serverinfo)) {
	sendResponse(false, 7, "Данная функция недоступна на вашем сервере!", [ 
		"received" => $server_id
	]);
}

if ($type == "get") {
	if (!isset($serverinfo->spcarall) || $serverinfo->spcarall <= 0) {
		sendResponse(false, 8, "За последнее время на сервере ещё не делали спавн транспорта!");
	}
	sendResponse(true, 0, "Информация успешно получена", [ 
		"sec" => time() - $serverinfo->spcarall
	]);
}

if ($type == "update") {
	$serverinfo->spcarall = time();
	if (!R::store($serverinfo)) {
		sendResponse(false, 9, "Ошибка сохранения информации, сообщите разработчикам!");
	}
	sendResponse(true, 0, "Информация успешно обновлена");
}
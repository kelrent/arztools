<?php
$token = filter_input(INPUT_POST, 'token');
$server_id = filter_input(INPUT_POST, 'server', FILTER_VALIDATE_INT);
$type = filter_input(INPUT_POST, 'type');
$message = filter_input(INPUT_POST, 'message');

$game = getGameProject();

if (!isset($token, $server_id, $type)) {
	sendResponse(false, 1, "Ошибка доступа");
} elseif (!isAuthTokenValid($token)) {
	sendResponse(false, 2, "Ошибка доступа");
} elseif (!in_array($type, [ "get", "update" ])) {
	sendResponse(false, 3, "Ошибка доступа");
} elseif (!is_numeric($server_id) || $server_id < 0) {
	sendResponse(false, 4, "Ошибка доступа");
} elseif ($type == "update" && strlen($message) <= 0) {
	sendResponse(false, 5, "Ошибка доступа");
} elseif ($game == "unknown") {
	sendResponse(false, 6, "Ошибка доступа");
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [ $token ]);
checkUserinfo($userinfo, true);

R::selectDatabase("arizona_auth");
$serverinfo = R::findOne("servers", "number = ?", [ $server_id ]);
if (!is_object($serverinfo)) {
	sendResponse(false, 8, "Данная функция недоступна на вашем сервере!", [ 
		"received" => $server_id
	]);
}

$last_ao = json_decode($serverinfo->ao, true) ?: [ 
	"message" => [],
	"time" => 0
];

if ($type == "get") {
	if (count($last_ao["message"]) <= 0) {
		sendResponse(false, 9, "За последнее время на сервере ещё не отправляли сообщения в /ao");
	}

	sendResponse(true, 0, "Информация успешно получена", [ 
		"sec" => time() - $last_ao["time"],
		"messages" => $last_ao["message"]
	]);
}

if ($type == "update") {
	if (time() - $last_ao["time"] >= 30) {
		$last_ao["message"] = [ $message ];
	} else {
		if (in_array($message, $last_ao["message"])) {
			sendResponse(true, 0, "Сообщение уже было передано другим администратором");
		}
		array_push($last_ao["message"], $message);
	}
	$last_ao["time"] = time();

	$serverinfo->ao = json_encode($last_ao, JSON_NUMERIC_CHECK | JSON_UNESCAPED_UNICODE);
	if (!R::store($serverinfo)) {
		sendResponse(false, 10, "Ошибка сохранения информации, сообщите разработчикам!");
	}
	sendResponse(true, 0, "Информация успешно обновлена");
}

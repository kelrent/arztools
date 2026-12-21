<?php
$token = filter_input(INPUT_POST, 'token');
$server_id = filter_input(INPUT_POST, 'server', FILTER_VALIDATE_INT);
$type = filter_input(INPUT_POST, 'type');
$data = filter_input(INPUT_POST, 'json');

$tools = getToolsProject();

if (!isset($token, $server_id, $type)) {
	sendResponse(false, 1, "Ошибка доступа");
} elseif (!isAuthTokenValid($token)) {
	sendResponse(false, 2, "Ошибка доступа");
} elseif (!in_array($type, [ "get", "create" ])) {
	sendResponse(false, 3, "Ошибка доступа");
} elseif (!is_numeric($server_id) || $server_id < 0) {
	sendResponse(false, 4, "Ошибка доступа");
} elseif ($type == "create" && strlen($data) <= 0) {
	sendResponse(false, 5, "Ошибка доступа");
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

$backupinfo = R::findOne("backups", "auth = ? AND project = ?", [ $userinfo->id, $tools ]);

if ($type === "get") {
	if (!is_object($backupinfo)) {
		sendResponse(false, 9, "Вы ранее ещё не создавали резервную копию настроек");
	} elseif (!is_array(json_decode($backupinfo->data, true))) {
		sendResponse(false, 10, "Не удалось расшифровать данные (uID: {$backupinfo->id}), сообщите разработчикам!");
	}

	sendResponse(true, 0, "Резервная копия успешно загружена", [ 
		"json" => $backupinfo->data
	]);
}

if ($type === "create") {
	if (!is_array(json_decode($data, true))) {
		sendResponse(false, 11, "Невозможно создать резервную копию, неверный тип данных", [ 
			"received" => $data
		]);
	}

	if (!$backupinfo) {
		$new_backup = R::dispense("backups");
		$new_backup->auth = $userinfo->id;
		$new_backup->project = $tools;
		$new_backup->time = date("Y-m-d H:i:s");
		$new_backup->data = $data;
		if (!R::store($new_backup)) {
			sendResponse(false, 12, "Ошибка создания резервной копии, сообщите разработчикам!");
		}
		sendResponse(true, 0, "Резервная копия ваших настроек успешно создана!");
	} else {
		$backupinfo->data = $data;
		$backupinfo->time = date("Y-m-d H:i:s");
		if (!R::store($backupinfo)) {
			sendResponse(false, 13, "Ошибка создания резервной копии, сообщите разработчикам!");
		}
		sendResponse(true, 0, "Резервная копия ваших настроек успешно обновлена!");
	}
}
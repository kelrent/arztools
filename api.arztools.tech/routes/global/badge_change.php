<?php
$METHOD = "badge_change";
$USER = checkAccess($METHOD);

if ($USER === false) {
	sendResponse(false, 1, "Доступ запрещён");
} else {
	requestLog($METHOD, $USER);
}

$type = filter_input(INPUT_POST, "type"); // "vk" OR "discord" OR "auth"
$id = filter_input(INPUT_POST, "id", FILTER_VALIDATE_INT); // vk_id OR discord_id OR auth_id
$action = filter_input(INPUT_POST, "action"); // "give" OR "take"
$badge_id = filter_input(INPUT_POST, "badge", FILTER_VALIDATE_INT); // badge_id

if (!$type || !$id || !$action || !$badge_id) {
	sendResponse(false, 2, "Некоторые параметры не переданы", [ 
		"type" => isset($type),
		"id" => isset($id),
		"action" => isset($action),
		"badge" => isset($badge_id)
	]);
} elseif (!in_array($type, [ "vk", "discord", "auth" ])) {
	sendResponse(false, 3, "Параметр 'type' указан неверно", [ 
		"received" => $type
	]);
} elseif (!is_numeric($id)) {
	sendResponse(false, 4, "Параметр 'id' указан неверно", [ 
		"received" => $id
	]);
} elseif (!in_array($action, [ "give", "take" ])) {
	sendResponse(false, 5, "Параметр 'action' указан неверно", [ 
		"received" => $action
	]);
} elseif (!is_numeric($badge_id)) {
	sendResponse(false, 6, "Параметр 'badge' указан неверно", [ 
		"received" => $badge_id
	]);
}

$userinfo = null;
$userinfo = match ($type) {
	"vk" => R::findOne("users", "vk_id = ?", [ $id ]),
	"discord" => R::findOne("users", "ds_id = ?", [ $id ]),
	default => R::findOne("users", "id = ?", [ $id ])
};

if (!is_object($userinfo)) {
	sendResponse(false, 7, "Пользователь не найден");
}

$user_badges = json_decode($userinfo["badges"]) ?: [];
switch ($action) {
	case "give":
		if (in_array($badge_id, $user_badges)) {
			sendResponse(false, 8, "Пользователь уже имеет такой значок");
		}
		$user_badges[] = $badge_id;
		break;
	default:
		$index = array_search($badge_id, $user_badges);
		if ($index === false) {
			sendResponse(false, 9, "У пользователя нет такого значка");
		}
		unset($user_badges[ $index ]);
		break;
}

$user_badges = array_values($user_badges);
$userinfo->badges = json_encode($user_badges, JSON_NUMERIC_CHECK);
if (!R::store($userinfo)) {
	sendResponse(false, 10, "Ошибка выполнения операции, сообщите разработчику");
}
sendResponse(true, 0, "Данные о значках пользователя обновлены");
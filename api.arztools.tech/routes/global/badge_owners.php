<?php
$METHOD = "badge_owners";
$USER = checkAccess($METHOD);

if ($USER === false) {
	sendResponse(false, 1, "Доступ запрещён");
} else {
	requestLog($METHOD, $USER);
}

$badge_id = filter_input(INPUT_POST, "badge", FILTER_VALIDATE_INT);
if (!$badge_id) {
	sendResponse(false, 2, "Параметр 'badge' указан неверно", [ 
		"received" => $badge_id
	]);
}

R::selectDatabase("arizona_auth");
$owners = R::findAll("users", "JSON_CONTAINS(badges, '{$badge_id}')");

$result = [];
foreach ($owners as $user) {
	$result[] = [ 
		"id" => (int) $user->id,
		"vk" => (int) $user->vk_id,
		"discord_id" => $user->ds_id
	];
}

sendResponse(true, 0, "Успешно", $result, JSON_BIGINT_AS_STRING);
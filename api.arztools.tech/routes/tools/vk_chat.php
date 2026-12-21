<?php
$token = filter_input(INPUT_POST, 'token');
if (!isAuthTokenValid($token)) {
	return sendResponse(false, 1, "Ошибка доступа");
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [ $token ]);
checkUserinfo($userinfo, true);

function request_vk(bool $is_link): array|false {
	$url = "https://api.vk.ru/method/" . ($is_link ? "messages.getInviteLink" : "messages.getChat");
	$params = [ 
		"access_token" => USER_BOT_TOKEN,
		"v" => "5.131",
	];

	if ($is_link) {
		$params["peer_id"] = CHAT_MAIN_UBOT;
		$params["reset"] = 0;
	} else {
		$params["chat_id"] = CHAT_MAIN_UBOT - 2_000_000_000;
	}

	$response = curl_request($url, $params);
	return $response ? json_decode($response, true) : false;
}

// Получение ссылки на конференцию
$link_response = request_vk(true);
$link = $link_response['response']['link'] ?? null;

if (!is_string($link)) {
	return sendResponse(false, 3, "Не удалось получить ссылку на конференцию");
}

// Получение количества участников
$count_response = request_vk(false);
$count = $count_response['response']['members_count'] ?? null;

if (!is_int($count)) {
	return sendResponse(false, 4, "Не удалось получить количество участников конференции");
}

return sendResponse(true, 0, "Ссылка на беседу успешно получена", [ 
	"link" => $link,
	"count" => $count
]);
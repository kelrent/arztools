<?php
$token = filter_input(INPUT_POST, 'token');
$text = filter_input(INPUT_POST, 'text');
$lang = filter_input(INPUT_POST, 'lang');

if (!isset($token, $text, $lang)) {
	sendResponse(false, 1, "Ошибка выполнения запроса, попробуйте позже..");
} elseif (!isAuthTokenValid($token)) {
	sendResponse(false, 2, "Ошибка выполнения запроса, попробуйте позже..");
} elseif (!is_string($text)) {
	sendResponse(false, 3, "Ошибка выполнения запроса, попробуйте позже..");
} elseif (!is_string($lang)) {
	sendResponse(false, 4, "Ошибка выполнения запроса, попробуйте позже..");
}

$text = trim($text);
if (strlen($text) <= 0 || strlen($text) > 10_000) {
	sendResponse(false, 5, "Ошибка выполнения запроса, попробуйте позже..");
} elseif (!preg_match("/^[a-z]{2,3}$/", $lang)) {
	sendResponse(false, 6, "Ошибка выполнения запроса, попробуйте позже..");
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [ $token ]);
checkUserinfo($userinfo, true);

$url = "https://translate.api.cloud.yandex.net/translate/v2/translate";
$headers = [ 
	"Content-Type: application/json",
	"Authorization: Api-Key " . YANDEX_CLOUD_KEY
];
$data = [ 
	// "sourceLanguageCode" => "en",
	"targetLanguageCode" => $lang,
	"texts" => [ $text ],
	"speller" => true
];

$curl = curl_init();
curl_setopt($curl, CURLOPT_HTTPHEADER, $headers);
curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
curl_setopt($curl, CURLOPT_SSL_VERIFYHOST, false);
curl_setopt($curl, CURLOPT_SSL_VERIFYPEER, false);
curl_setopt($curl, CURLOPT_POSTFIELDS, json_encode($data));
curl_setopt($curl, CURLOPT_URL, $url);
curl_setopt($curl, CURLOPT_POST, true);
$response = curl_exec($curl);
if (curl_errno($curl)) {
	$response = curl_error($curl);
}

$json = @json_decode($response, true) ?? [];
if (isset( $json["translations"] )) {
	R::selectDatabase("arizona_tools");
	$new_log = R::dispense("translations");
	$new_log->auth_id = $userinfo->id;
	$new_log->text = $text;
	$new_log->lang = $lang;
	$new_log->response = $response;
	R::store($new_log);

	sendResponse(true, 0, "Успешный перевод текста", $json["translations"][0]);
}

sendResponse(false, 7, "Перевод не выполнен. Ошибка выполнения запроса..", [ 
	"response" => $response
]);
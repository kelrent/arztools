<?php
$token = filter_input(INPUT_POST, 'token');
$nick = filter_input(INPUT_POST, 'nick');
$server = filter_input(INPUT_POST, 'server', FILTER_VALIDATE_INT);
$level = filter_input(INPUT_POST, 'lvl', FILTER_VALIDATE_INT);
$text = filter_input(INPUT_POST, 'text');
$suspects = filter_input(INPUT_POST, 'suspects');

if (!isset($token, $nick, $server, $level, $text)) {
	sendResponse(false, 1, "Ошибка отправки обращения, сообщите разработчику!");
} elseif (!isAuthTokenValid($token)) {
	sendResponse(false, 2, "Ошибка отправки обращения, сообщите разработчику!");
} elseif (!isSampNameValid($nick)) {
	sendResponse(false, 3, "Ошибка отправки обращения, сообщите разработчику!");
} elseif (!is_numeric($server) || $server < 0) {
	sendResponse(false, 4, "Ошибка отправки обращения, сообщите разработчику!");
} elseif (!is_numeric($level)) {
	sendResponse(false, 5, "Ошибка отправки обращения, сообщите разработчику!");
}

$suspects_parsed = [];
if (is_string($suspects)) {
	$suspects = mb_convert_encoding($suspects, "UTF-8", "auto");
	$suspects_parsed = @json_decode($suspects, true);
	if (is_array($suspects_parsed)) {
		$suspects_parsed = array_values(array_unique($suspects_parsed));
	}
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [ $token ]);
checkUserinfo($userinfo, true);

$text = trim(strval($text));
if (strlen($text) == 0) {
	sendResponse(false, 7, "Отправлен пустой текст обращения");
}

if (preg_match("/^\[(\d{2})\](.+)/", $nick, $nick_match)) {
	$server = intval($nick_match[1]);
}

R::selectDatabase("arizona_auth");
$serverinfo = R::findOne("servers", "number = ?", [ $server ]);
if (!is_object($serverinfo)) {
	sendResponse(false, 8, "Отправка обращений в технический раздел с вашего сервера недоступна");
}

R::selectDatabase("default");
$dialogs = R::findAll("conferences", "server = ? AND tech = 1", [ $server ]);
if (count($dialogs) <= 0) {
	sendResponse(false, 13, "Сервер {COL}{$serverinfo["name"]}{DEF} не подключен к системе технических обращений!");
}

R::selectDatabase("arizona_bot");
$createTech = R::dispense("techquestions");
$createTech->is_game = 1;
$createTech->quested = $nick;
$createTech->nickname = json_encode($suspects_parsed, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
$createTech->lvl = $level;
$createTech->text = $text;
$createTech->server = $server;
$tech_id = R::store($createTech);
if (!$tech_id) {
	sendResponse(false, 14, "Не удалось создать обращение, попробуйте позже..");
}

$nickList = "⛔ Никнеймы в обращении не найдены!";
if (count($suspects_parsed) > 0) {
	$nickList = "👤 Найденные никнеймы в сообщении:";
	foreach ($suspects_parsed as $i => $suspect) {
		$nickList .= "\n" . ($i + 1) . ") {$suspect}";
	}
}

$tMessage = [ 
	"📨 Новое обращение №{$tech_id}:",
	"",
	"🙎‍♂ Отправитель: @id{$userinfo->vk_id} ({$nick}) [{$level} LVL]",
	"💻 Отправлено с помощью @arztools (Arizona Tools)",
	"⏳ Время отправления: " . date("d.m.Y H:i:s", time()) . " (MSK)",
	"",
	"✉ Сообщение:",
	"{$text}",
	"",
	"{$nickList}",
	"",
	"💡 Для ответа используйте свайп («Ответить») или команду /sendtech {$tech_id} [ответ]"
];

if ($userinfo->id == 3) {
	sendResponse(true, 0, "Success!", []);
}

$received = 0;
foreach ($dialogs as $chat) {
	$response = json_decode(VK_sendMessage(
		$chat->peer + 2_000_000_000,
		implode("\n", $tMessage),
		json_encode([ 
			"buttons" => [ 
				[ 
					[ 
						"action" => [ 
							"type" => "text",
							"label" => "📦 Закрыть без ответа",
							"payload" => [ 
								"command" => "closetech",
								"id" => $tech_id
							]
						],
						"color" => "negative"
					]
				]
			],
			"inline" => true
		])
	), true);

	if (!isset($response["error"])) {
		$received++;
	}
}

if ($received <= 0) {
	sendResponse(false, 15, "Не удалось доставить обращение! Сообщите разработчикам!", [ 
		"conferences" => count($dialogs),
		"question_id" => $tech_id
	]);
}

sendResponse(true, 0, "Обращение успешно доставлено, ожидайте ответа от технической администрации!", [ 
	"conferences" => count($dialogs),
	"received" => $received
]);
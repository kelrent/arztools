<?php
// $token = filter_input(INPUT_POST, 'token');
// $nick = filter_input(INPUT_POST, 'nick');
// $server_id = filter_input(INPUT_POST, 'server', FILTER_VALIDATE_INT);
// $step = filter_input(INPUT_POST, 'step', FILTER_VALIDATE_INT);

// $game = getGameProject();

// ! Debug
$token = "nebolshiekakashechki";
$nick = "Jeffy_Cosmo";
$server_id = 8;
$step = 2;

$game = "arizona";

if (!isset($token, $server_id, $step)) {
	sendResponse(false, 1, "Ошибка доступа");
} elseif (!isAuthTokenValid($token)) {
	sendResponse(false, 2, "Ошибка доступа");
} elseif (!is_numeric($server_id) || $server_id < 0) {
	sendResponse(false, 3, "Ошибка доступа");
} elseif (!in_array($step, [ 1, 2 ])) {
	sendResponse(false, 4, "Ошибка доступа");
} elseif ($step === 2 && !isSampNameValid($nick)) {
	sendResponse(false, 5, "Ошибка доступа");
} elseif ($game === "unknown" || $game === "five") {
	sendResponse(false, 6, "Недоступно на вашем проекте");
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [ $token ]);
checkUserinfo($userinfo, true);

R::selectDatabase("arizona_auth");
$serverinfo = R::findOne("servers", "number = ?", [ $server_id ]);
if (!is_object($serverinfo)) {
	sendResponse(false, 7, "Данная функция недоступна на этом сервере!", [ 
		"server_id" => $server_id
	]);
} elseif ($step === 2 && preg_match("/^\[(\d{2})\](.+)/", $nick, $nick_match)) {
	sendResponse(false, 8, "Вы на чужом сервере, запрос аццепта недоступен!", [ 
		"server_id" => $server_id,
		"nick" => $nick
	]);
}

R::selectDatabase("default");
$accept_cf = R::findOne("conferences", "server = ? AND accept = 1 AND peer != 0 ORDER BY id DESC", [ $server_id ]);
if (!is_object($accept_cf)) {
	sendResponse(false, 9, "Ваш сервер не подключен к системе выдачи аццептов!");
}

if ($step === 1) {
	R::selectDatabase("default");
	$accept_server = R::findone("serverlist", "id = ?", [ $server_id ]);
	if (!@$accept_server->acceptnick) {
		sendResponse(false, 10, "Не удалось найти получателя кода, сообщите разработчикам!");
	}
	sendResponse(true, 0, "Получатель кода успешно найден", [ 
		"nick" => $accept_server->acceptnick
	]);
}

if ($step === 2) {
	R::selectDatabase("arizona_tools");
	$result = R::getRow("SELECT `time` FROM `accepts` WHERE nick = ? AND server = ? ORDER BY id DESC", [ $nick, $server_id ]);
	if (is_object($result) && (time() - strtotime($result["time"])) <= 60) {
		sendResponse(false, 11, "Вы недавно уже запрашивали аццепт!");
	}

	R::selectDatabase('arizona_tools');
	$gameinfo = R::findOne('users', 'nick = ? AND server = ?', [ $nick, $server_id ]);
	if (!is_object($gameinfo)) {
		sendResponse(false, 12, "Не удалось запросить аццепт, сообщите разработчикам!");
	}

	if ($gameinfo->updated < $userinfo->updated) {
		sendResponse(false, 13, "Ваши данные ещё не обновились, попробуйте через минуту..");
	}

	R::selectDatabase('arizona_tools');
	$new_accept = R::dispense("accepts");
	$new_accept->nick = $nick;
	$new_accept->server = $server_id;
	$accept_id = R::store($new_accept);
	if (!$accept_id) {
		sendResponse(false, 14, "Не удалось запросить аццепт, сообщите разработчикам!");
	}

	$information = "";
	$buttons = [];
	
	array_push($buttons, 
		[ 
			[ 
				"action" => [ 
					"type" => "callback",
					"label" => "🔎 Детальная проверка IP",
					"payload" => [ 
						"command" => "getIP",
						"nick" => $nick,
						"server" => $server_id
					]
				],
				"color" => "primary"
			],
		],
		[ 
			[ 
				"action" => [ 
					"type" => "callback",
					"label" => "Подтвердить",
					"payload" => [ 
						"command" => "acceptUser",
						"value" => 1,
						"game" => 1,
						"nick" => $nick,
						"server" => $server_id
					]
				],
				"color" => "positive"
			],
			[ 
				"action" => [ 
					"type" => "callback",
					"label" => "Отклонить",
					"payload" => [ 
						"command" => "acceptUser",
						"value" => 0,
						"game" => 1,
						"nick" => $nick,
						"server" => $server_id
					]
				],
				"color" => "negative"
			]
		]
	);

	$information .= "\n\nℹ️ Сходство серийных номеров:";
	$r_eq_v_serial = $gameinfo->r_serial === $gameinfo->v_serial ? "↢✅↣" : "↢⚠️↣";
	$v_eq_l_serial = $gameinfo->v_serial === $gameinfo->l_serial ? "↢✅↣" : "↢⚠️↣";
	$information .= "\n[ REG ] {$r_eq_v_serial} [ LAST ] {$v_eq_l_serial} [ NOW ]";

	$information .= "\n\nℹ️ Сходство IP адресов:";
	$r_eq_v_ip = compareIPsByOctets($gameinfo->r_ip, $gameinfo->v_ip, 3) ? "↢✅↣" : "↢⚠️↣";
	$v_eq_l_ip = compareIPsByOctets($gameinfo->v_ip, $gameinfo->l_ip, 3) ? "↢✅↣" : "↢⚠️↣";
	$information .= "\n[ REG ] {$r_eq_v_ip} [ LAST ] {$v_eq_l_ip} [ NOW ]";

	$mentions = [];
	if ($userinfo->is_staff) {
		$mentions = [ "😇 Поскольку вы являетесь разработчиком, то сообщение доставлено напрямую вам" ];
	} else {
		R::selectDatabase("default");
		$staff = R::findall("users", "server = ? AND access > 0 AND lvl >= ? AND lvl <= ?", [ $server_id, ($server_id >= 500 ? 5 : 6), 7 ]);
		foreach ($staff as $user) {
			$mentions[] = "@id{$user["vkid"]} ({$user["nick"]})";
		}
	}

	R::selectDatabase("arizona_tools");
	$serial_count = R::count("logins", "nick = ? AND server = ? AND serial = ?", [ $nick, $server_id, $gameinfo->l_serial ]);
	
	$ip_count = "Нет данных";
	$binaryIP = inet_pton($gameinfo->l_ip);
    if ($binaryIP !== false) {
		R::selectDatabase("arizona_tools");
		$ip_count = R::count("logins", "nick = ? AND server = ? AND ip = ?", [ $nick, $server_id, $binaryIP ]);
    }

	$tMessage = [ 
		"❗Запрос аццепта",
		"",
		"➖ Администратор: @id{$userinfo->vk_id} ({$nick})",
		"➖ Игровой уровень: {$gameinfo->level}",
		"➖ Запрошено через @arztools (Arizona Tools)",
		"➖ Входов c текущего серийника: {$serial_count}",
		"➖ Входов c текущего IP: {$ip_count}",
		"",
		$information,
		"",
		implode(", ", $mentions)
	];

	$response = json_decode(VK_sendMessage(
		$userinfo->is_staff ? $userinfo->vk_id : $accept_cf["peer"] + 2_000_000_000,
		implode("\n", $tMessage),
		json_encode([ "buttons" => $buttons, "inline" => true ], JSON_UNESCAPED_UNICODE | JSON_NUMERIC_CHECK),
		null,
		null,
		DEV_MAIN_BOT_TOKEN
	), true);

	if (!$response || @$response["error"]) {
		R::selectDatabase("arizona_tools");
		$accept = R::findOne("accepts", "id = ?", [ $accept_id ]);
		if (is_object($accept)) {
			$accept->status = 3;
			R::store($accept);
		}
		sendResponse(false, 15, "Ошибка на стороне VK, попробуйте позже..", [ $response["error"] ]);
	}

	sendResponse(true, 0, "Аццепт успешно запрошен, ожидайте решения!");
}
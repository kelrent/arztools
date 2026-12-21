<?php
require_once ROOT_DIR . '/util/logs-api.php';

$token = filter_input(INPUT_POST, 'token');
$nick = filter_input(INPUT_POST, 'nick');
$server_id = filter_input(INPUT_POST, 'server', FILTER_VALIDATE_INT);
$step = filter_input(INPUT_POST, 'step', FILTER_VALIDATE_INT);

$game = getGameProject();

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
$acceptinfo = R::findAll("conferences", "server = ? AND accept = 1 AND peer != 0", [ $server_id ]);
if (count($acceptinfo) <= 0) {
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

	array_push($buttons, [ 
		[ 
			"action" => [ 
				"type" => "text",
				"label" => "✅ Подтвердить",
				"payload" => [ 
					"command" => "giveaccept",
					"type" => "yes",
					"nickname" => $nick,
					"findn" => null,
					"server" => $server_id,
					"game" => true
				]
			],
			"color" => "primary"
		],
		[ 
			"action" => [ 
				"type" => "text",
				"label" => "❌ Отклонить",
				"payload" => [ 
					"command" => "giveaccept",
					"type" => "no",
					"nickname" => $nick,
					"findn" => null,
					"server" => $server_id,
					"game" => true
				]
			],
			"color" => "primary"
		]
	]);

	$information .= "\n\n*️⃣ Сходство серийных номеров:";
	$r_eq_v_serial = $gameinfo->r_serial === $gameinfo->v_serial ? "↢✅↣" : "↢⚠️↣";
	$v_eq_l_serial = $gameinfo->v_serial === $gameinfo->l_serial ? "↢✅↣" : "↢⚠️↣";
	$information .= "\n[ REG ] {$r_eq_v_serial} [ LAST ] {$v_eq_l_serial} [ NOW ]";

	$information .= "\n\n🛜 Сходство IP адресов из БД тулса:";
	$r_eq_v_ip = compareIPsByOctets($gameinfo->r_ip, $gameinfo->v_ip, 3) ? "↢✅↣" : "↢⚠️↣";
	$v_eq_l_ip = compareIPsByOctets($gameinfo->v_ip, $gameinfo->l_ip, 3) ? "↢✅↣" : "↢⚠️↣";
	$information .= "\n[ REG ] {$r_eq_v_ip} [ LAST ] {$v_eq_l_ip} [ NOW ]";

	$lat = null;
	$lon = null;

	$logsAPI = new LogsAPI();
	$ips_info = $logsAPI->getUserIPs($nick, $server_id);

	if (!$ips_info) {
		$information .= "\n\n⚠ Не удалось получить информацию об IP адресах из логов!";
	} else {
		$information .= "\n\n🔐 Информация из логов:";

		$reg_info = checkIP($ips_info["reg"]);
		if ($reg_info["status"] !== "success") {
			$information .= "\n🏳️ REG-IP: {$ips_info["reg"]} [ Нет подробностей ]";
		} else {
			$r_flag = getFlagEmojiByCountry($reg_info["country"]);
			$information .= "\n{$r_flag} REG-IP: {$ips_info["reg"]} [ {$reg_info["country"]}, {$reg_info["city"]}, {$reg_info["as"]} ]";
		}

		$last_info = checkIP($ips_info["last"]);
		if ($last_info["status"] !== "success") {
			$information .= "\n🏳️ LAST-IP: {$ips_info["last"]} [ Нет подробностей ]";
		} else {
			$l_flag = getFlagEmojiByCountry($last_info["country"]);
			$information .= "\n{$l_flag} LAST-IP: {$ips_info["last"]} [ {$last_info["country"]}, {$last_info["city"]}, {$last_info["as"]} ]";

			$lat = $last_info["lat"];
			$lon = $last_info["lon"];
		}

		if ($reg_info["status"] === "success" && $last_info["status"] === "success") {
			$dist_between = distanceInfo($reg_info["lat"], $reg_info["lon"], $last_info["lat"], $last_info["lon"]);
			$information .= "\n↔ Примерное расстояние: [ {$dist_between} ]";
		}
	}

	$mentions = [];
	if ($userinfo->is_staff) {
		$mentions = [ "😇 Поскольку вы являетесь разработчиком, то сообщение доставлено напрямую вам" ];
	} else {
		R::selectDatabase("default");
		$staff = R::findall("users", "server = ? AND access >= ? AND access <= ?", [ $server_id, ($server_id >= 500 ? 5 : 6), 7 ]);
		foreach ($staff as $user) {
			$mentions[] = "@id{$user["vkid"]} ({$user["nick"]})";
		}
	}

	$tMessage = [ 
		"❗ Запрос аццепта",
		"",
		"👥 Администратор: @id{$userinfo->vk_id} ({$nick}) [{$gameinfo->level} LVL]",
		"🎮 Запрошено с помощью Arizona Tools",
		"",
		$information,
		"",
		implode(", ", $mentions)
	];

	foreach ($acceptinfo as $dialog) {
		$response = json_decode(VK_sendMessage(
			$userinfo->is_staff ? $userinfo->vk_id : $dialog["peer"] + 2_000_000_000,
			implode("\n", $tMessage),
			json_encode([ 
				"buttons" => $buttons,
				"inline" => true
			], JSON_UNESCAPED_UNICODE | JSON_NUMERIC_CHECK),
			$lat,
			$lon
		), true);

		if (!$response || @$response["error"]) {
			R::selectDatabase("arizona_tools");
			$accept = R::findOne("accepts", "id = ?", [ $accept_id ]);
			if (is_object($accept)) {
				$accept->status = 3;
				R::store($accept);
			}
			sendResponse(false, 15, "Ошибка на стороне VK, попробуйте позже..");
		}
	}
	sendResponse(true, 0, "Аццепт успешно запрошен, ожидайте решения!");
}
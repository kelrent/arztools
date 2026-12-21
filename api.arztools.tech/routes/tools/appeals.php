<?php
// REQUIRED PARAMETERS
$token = filter_input(INPUT_POST, 'token');
$nick = filter_input(INPUT_POST, 'nick');
$server = filter_input(INPUT_POST, 'server', FILTER_VALIDATE_INT);
$build = filter_input(INPUT_POST, 'build', FILTER_VALIDATE_INT);
$level = filter_input(INPUT_POST, 'lvl', FILTER_VALIDATE_INT);
$ip = filter_input(INPUT_POST, 'ip');
$is_beta = filter_input(INPUT_POST, 'beta', FILTER_VALIDATE_BOOLEAN);
$type = filter_input(INPUT_POST, 'type', FILTER_VALIDATE_INT);
$description = filter_input(INPUT_POST, 'description');

// SECONDARY PARAMETERS
$expect = filter_input(INPUT_POST, 'expect');
$proofs = filter_input(INPUT_POST, 'demo');
$cpu = filter_input(INPUT_POST, 'cpu');
$memory = filter_input(INPUT_POST, 'memory');
$gpu = filter_input(INPUT_POST, 'gpu');
$ls = filter_input(INPUT_POST, 'load_string');
$dir = filter_input(INPUT_POST, 'dir');
$uptime = filter_input(INPUT_POST, 'playtime', FILTER_VALIDATE_INT);
$resolution = filter_input(INPUT_POST, 'resolution');
$asi = filter_input(INPUT_POST, 'asi');
$sf = filter_input(INPUT_POST, 'sf');
$cleo = filter_input(INPUT_POST, 'cleo');
$moon = filter_input(INPUT_POST, 'moon');

if (isset($_POST["log"])) {
	$_POST["log"] = mb_convert_encoding(
		urlencode($_POST["log"]),
		'windows-1251',
		'UTF-8'
	);
}

if (isset($_POST["crashlog"])) {
	$_POST["crashlog"] = mb_convert_encoding(
		urlencode($_POST["crashlog"]),
		'windows-1251',
		'UTF-8'
	);
}

$user_ip = getCurrentUserIP();
$project = getToolsProject();
$game = getGameProject();

if (!isset($token, $nick, $server, $build, $level, $ip, $is_beta, $type, $description)) {
	sendResponse(false, 1, "Ошибка доступа");
} elseif (!isAuthTokenValid($token)) {
	sendResponse(false, 2, "Ошибка доступа");
} elseif (!isSampNameValid($nick)) {
	sendResponse(false, 3, "Ошибка доступа");
} elseif (!is_numeric($build) || $build <= 0) {
	sendResponse(false, 4, "Ошибка доступа");
} elseif (!is_numeric($server) || $server < 0) {
	sendResponse(false, 5, "Ошибка доступа");
} elseif (!is_numeric($level) || $level < 1 || $level > 9) {
	sendResponse(false, 6, "Ошибка доступа");
} elseif (!is_numeric($type) || $type < 1 || $type > 2) {
	sendResponse(false, 7, "Ошибка доступа");
} elseif ($type == 1 && strlen($expect) == 0) {
	sendResponse(false, 8, "Ошибка доступа");
} elseif ($game == "unknown") {
	sendResponse(false, 9, "Ошибка доступа");
}

R::selectDatabase("arizona_auth");
$userinfo = R::findOne("users", "token = ?", [ $token ]);
checkUserinfo($userinfo, true);

if ($userinfo->rmute_until !== 0) {
	if ($userinfo->rmte_until === -1) {
		sendResponse(false, 10, "Вам {COL}навсегда{DEF} запрещено обращаться к разработчикам!");
	} elseif ($userinfo->rmute_until > time()) {
		$str_date_end = date('d.m.Y H:i', $userinfo->rmute_until);
		sendResponse(false, 11, "Вам запрещено создавать обращения к разработчикам до {COL}{$str_date_end}!", [ 
			"reason" => $userinfo->rmute_reason
		]);
	}
}

$isVC = $server == 1000;
if (preg_match("/^\[(\d{2})\](.+)/", $nick, $nick_match)) {
	$server = intval($nick_match[1]);
	$nick = $nick_match[2];
}

R::selectDatabase("arizona_auth");
$serverinfo = R::findOne("servers", "number = ?", [ $server ]);
if (!is_object($serverinfo)) {
	sendResponse(false, 9, "Отправка обращений с этого сервера недоступна");
}

$hashtags = [ $type == 1 ? "#bug" : "#improvement", "#{$game}" ];
$chat_id = CHAT_TEAM;

switch ($game) {
	case "arizona":
		$chat_id = STAFF["Cosmo"];
		break;
	case "rodina":
		$chat_id = STAFF["Cosmo"];
		break;
	case "five":
		$chat_id = STAFF["Elvis"];
		break;
	default:
		sendResponse(false, 15, "Ошибка доступа");
		break;
}

$country = "⚠";
$ip_info = checkIP($user_ip, 49177, "ru");
if ($ip_info["status"] === "success") {
	$country = getFlagEmojiByCountry($ip_info["country"]);
}

$client = isMobile() ? "📞 Mobile" : "💻 PC";
$hashtags = implode(" ", $hashtags);
$server_name = $isVC ? "Vice City | {$server}" : $serverinfo["name"];
$str_nick = "@id{$userinfo->vk_id} ({$nick})";
$url_code = generateRandomKey(64);

if (!isset($proofs) || strlen($proofs) == 0) {
	$proofs = "[ не указано ]";
}

R::selectDatabase("arizona_tools");
$new_appeal = R::dispense("appeals");
$new_appeal->user_id = $userinfo->id;
$new_appeal->server = $server;
$new_appeal->type = $type;
$new_appeal->question = $description;
$new_appeal->info = json_encode($_POST);
$new_appeal->url_code = $url_code;
$appeal_id = R::store($new_appeal);
if (!$appeal_id) {
	sendResponse(false, 19, "Не удалось отправить обращение, попробуйте позже");
}

if ($type == 1) {
	$answer_message = "🐞 Баг/Недоработка:
	От {$country} {$str_nick} [{$server_name}] [{$level} LVL]

	📢 Описание проблемы:
	{$description}

	❓ Ожидаемый результат:
	{$expect}

	🎥 Доказательства:
	{$proofs}

	{$client} | {$hashtags}
	ID: {$appeal_id}";
} else {
	$answer_message = "💡 Предложение по улучшению:
	От {$country} {$str_nick} [{$server_name}] [{$level} LVL]

	👉 Суть предложения:
	{$description}

	{$client} | {$hashtags}
	ID: {$appeal_id}";
}

$vk_buttons = [ 
	"buttons" => [ 
		[ 
			[ 
				"action" => [ 
					"type" => "text",
					"label" => "⛔ Заблокировать",
					"payload" => [ 
						"command" => "reportmute",
						"nick" => $nick,
						"server" => $server,
						"descid" => $appeal_id
					]
				],
				"color" => "primary"
			],
			[ 
				"action" => [ 
					"type" => "open_link",
					"label" => "⭐ Arizona Auth",
					"link" => "https://auth.arztools.tech/profile?id={$userinfo->id}"
				]
			]
		]
	],
	"inline" => true
];

if ($type == 1) {
	$vk_buttons["buttons"][] = array(
		[ 
			"action" => [ 
				"type" => "open_link",
				"label" => "⚙️ Technical Info",
				"link" => "https://api.arztools.tech/client_info?id={$url_code}"
			]
		]
	);
}

$vk_answer = VK_sendMessage($chat_id, $answer_message, json_encode($vk_buttons));
$vk_answer = json_decode($vk_answer, true);
if (isset($vk_answer["error"])) {
	R::selectDatabase("arizona_tools");
	$deleted = R::hunt("appeals", "id = ?", [ $appeal_id ]);
	sendResponse(false, 20, "Ошибка на стороне VK, попробуйте позже..", [ 
		"deleted" => $deleted > 0,
		"vk" => $vk_answer
	]);
}
sendResponse(true, 0, "Обращение успешно отправлено!", [ 
	"id" => $appeal_id
]);
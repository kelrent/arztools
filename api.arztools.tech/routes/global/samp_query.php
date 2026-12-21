<?php
include_once ROOT_DIR . "/util/samp_query.php";

$ip = filter_input(INPUT_GET, "ip", FILTER_VALIDATE_IP, FILTER_FLAG_IPV4);
$port = filter_input(INPUT_GET, "port", FILTER_VALIDATE_INT);

if (!$ip || !$port) {
	sendResponse(false, 1, "Переданы не все параметры", [
		"query" => ["ip" => $ip, "port" => $port]
	]);
}

requestLog("samp_query", "guest");

$dateNow = new DateTime();
$cacheDir = sys_get_temp_dir() . "/samp_query";
$cachePath = "{$cacheDir}/{$ip}:{$port}.json";

if (!is_dir($cacheDir)) {
	mkdir($cacheDir, 0777, true);
}

if (file_exists($cachePath)) {
	$cachedData = json_decode(file_get_contents($cachePath), true);

	if (is_array($cachedData)) {
		$lastUpdate = DateTime::createFromFormat(DateTimeInterface::ATOM, $cachedData["last_update"]);

		if ($lastUpdate && ($dateNow->getTimestamp() - $lastUpdate->getTimestamp() < 60)) {
			sendResponse(true, 0, "Информация о сервере получена", $cachedData);
		}
	}
}

$response = [
	"is_online" => false,
	"last_update" => $dateNow->format(DateTimeInterface::ATOM),
	"query" => [
		"ip" => $ip,
		"port" => $port
	]
];

$query = new SampQueryAPI($ip, $port);
if ($query->isOnline()) {
	$response["is_online"] = true;
	$response["info"] = $query->getInfo();
	$response["rules"] = $query->getRules();

	$players = $query->getPlayers();
	if (!empty($players)) {
		$response["players"] = $players;
	}
}

file_put_contents(
	$cachePath,
	json_encode($response, JSON_UNESCAPED_UNICODE)
);

sendResponse(true, 0, "Информация о сервере " . ($response["is_online"] ? "получена" : "не получена"), $response);

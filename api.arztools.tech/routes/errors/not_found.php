<?php
include_once ROOT_DIR . "/util/http.php";

function not_found_handler(): void {
	@httpDebugLog(404);

	$response = json_encode([
		"status" => false,
		"error" => 404,
		"message" => "Не найдено",
		"data" => ["query" => $_SERVER["REQUEST_URI"]]
	], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

	header("Content-Type: application/json");
	http_response_code(404);
	exit($response);
}
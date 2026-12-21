<?php
include_once ROOT_DIR . "/util/http.php";
@httpDebugLog(504);

$response = json_encode([ 
	"status" => false,
	"error" => 504,
	"message" => "Превышено время ожидания",
	"data" => []
], JSON_UNESCAPED_UNICODE);

header("Content-Type: application/json");
http_response_code(504);
exit($response);
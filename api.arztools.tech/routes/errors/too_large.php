<?php
include_once ROOT_DIR . "/util/http.php";
@httpDebugLog(413);

$response = json_encode([ 
    "status" => false,
    "error" => 413,
    "message" => "Слишком большой размер тела запроса (максимум 10 MB)",
    "data" => []
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

header("Content-Type: application/json");
http_response_code(413);
exit($response);
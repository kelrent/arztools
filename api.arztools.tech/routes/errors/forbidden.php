<?php
include_once ROOT_DIR . "/util/http.php";
@httpDebugLog(403);

$response = json_encode([ 
    "status" => false,
    "error" => 403,
    "message" => "Доступ запрещён",
    "data" => []
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

header("Content-Type: application/json");
http_response_code(403);
exit($response);
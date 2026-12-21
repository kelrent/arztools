<?php
include_once ROOT_DIR . "/util/GitInfo.php";

$message = "Welcome to the Arizona Tools API!";
$flags = JSON_DEFAULT_FLAGS | JSON_PRETTY_PRINT;

$data = [
    "hash" => GitInfo::commit_hash(),
    "last_update" => GitInfo::commit_date(),
    "your_ip" => getCurrentUserIP(),
    "contact" => CONTACT_LINK
];

sendResponse(true, 0, $message, $data, $flags);
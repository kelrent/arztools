<?php
$user_id = filter_input(INPUT_GET, "id", FILTER_VALIDATE_INT);

if (!$user_id) {
    header("Content-Type: text/plain");
    http_response_code(400);
    exit('Invalid user ID');
}

$avatar_path = ROOT_DIR . "/img/auth/avatars/{$user_id}.jpg";
if (file_exists($avatar_path) && is_readable($avatar_path)) {
    $URL = "/img/auth/avatars/{$user_id}.jpg";
} else {
    $URL = "/img/auth/default_avatar.jpg";
}

header("Cache-Control: public, max-age=3600");
header("Location: {$URL}", true, 302);
exit;
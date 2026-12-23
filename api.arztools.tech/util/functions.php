<?php
define("JSON_DEFAULT_FLAGS", JSON_NUMERIC_CHECK | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

function sendResponse(bool $status = true, int $code = 0, string $message = '', mixed $data = null, int $json_flags = JSON_DEFAULT_FLAGS, int $http_code = 200): void {
    $response = [
        "status" => $status,
        "error" => $code,
        "message" => $message,
        "data" => $data
    ];

    if (!headers_sent()) {
        header('Content-Type: application/json; charset=utf-8');
        http_response_code($http_code);
    }

    echo json_encode($response, $json_flags);
    exit;
}

function validateParams(array $expectedTypes, bool $display_errors = true, bool $strict_mode = false): object {
    $body = file_get_contents("php://input");
    if ($body === false || trim($body) === '') {
        sendResponse(
            false, 
            100, 
            $display_errors ? "Пустое тело запроса" : "Доступ запрещён", 
            [], 
            JSON_DEFAULT_FLAGS, 
            $strict_mode ? ($display_errors ? 400 : 403) : 200
        );
    }

    $jsonParams = json_decode($body, true);
    if (json_last_error() !== JSON_ERROR_NONE || !is_array($jsonParams)) {
        sendResponse(
            false, 
            100, 
            $display_errors ? "Невалидное тело запроса" : "Доступ запрещён", 
            [], 
            JSON_DEFAULT_FLAGS, 
            $strict_mode ? ($display_errors ? 400 : 403) : 200
        );
    }

    $validatedParams = [];
    $invalidParams = [];

    foreach ($expectedTypes as $key => $types) {
        if (!array_key_exists($key, $jsonParams)) {
            $invalidParams[$key] = "Не получено";
            continue;
        }

        $value = $jsonParams[$key];
        $typesArray = explode('|', $types);

        $isValid = false;
        foreach ($typesArray as $type) {
            $isValid = match ($type) {
                'string' => is_string($value),
                'int' => is_int($value),
                'float' => is_float($value),
                'bool' => is_bool($value),
                'array' => is_array($value),
                default => false
            };

            if ($isValid) {
                break;
            }
        }

        if (!$isValid) {
            $invalidParams[$key] = "Ожидался тип(s) {$types}, получен " . gettype($value);
        } else {
            $validatedParams[$key] = $value;
        }
    }

    if (!empty($invalidParams)) {
        sendResponse(
            false, 100,
            $display_errors ? "Ошибка валидации" : "Доступ запрещён",
            $display_errors ? $invalidParams : [],
            JSON_DEFAULT_FLAGS, 
            $strict_mode ? ($display_errors ? 400 : 403) : 200
        );
    }

    return (object) $validatedParams;
}

function getToolsVersion(?string $user_agent = null): int {
    $user_agent ??= $_SERVER["HTTP_USER_AGENT"];
    preg_match("/^.+\-(\d+)$/i", $user_agent, $matches);
    return intval(@$matches[1] ?? -1);
}

function getToolsProject(?string $user_agent = null): string {
    $user_agent ??= $_SERVER["HTTP_USER_AGENT"];
    preg_match("/^(.+)\-\d+$/i", $user_agent, $matches);
    return strval(@$matches[1] ?? "Unknown");
}

function getGameProject(?string $user_agent = null, bool $full = false): string {
    $user_agent ??= $_SERVER["HTTP_USER_AGENT"];
    preg_match("/^(.+)\-\d+$/i", $user_agent, $matches);
    return match (strval(@$matches[1] ?? "")) {
        "Arizona" => $full ? "Arizona RP" : "arizona",
        "MobileA" => $full ? "Arizona RP" : "arizona",
        "Rodina" => $full ? "Rodina RP" : "rodina",
        "MobileR" => $full ? "Rodina RP" : "rodina",
        "Five" => $full ? "Arizona V" : "five",
        default => "unknown"
    };
}

function isArizona(): bool {
    return getGameProject() === "arizona";
}

function isRodina(): bool {
    return getGameProject() === "rodina";
}

function isFive(): bool {
    return getGameProject() === "five";
}

function isMobile(): bool {
    return in_array(getToolsProject(), [ "MobileA", "MobileR" ]);
}

function extractBearerToken(?string $authorization = null): string {
    $authorization ??= $_SERVER["HTTP_AUTHORIZATION"] ?? '';
    if (preg_match('/Bearer\s+(\S+)/i', $authorization, $matches)) {
        return $matches[1];
    }
    return '';
}

function checkAccess(string $api_name): false|string {
    $token = extractBearerToken();
    $user = @BEARER_LIST[ $token ];

    if (!isset($user) || !in_array($api_name, $user["allowed_methods"])) {
        return false;
    }

    if (isset($user["allowed_ips"])) {
        $user_ip = getCurrentUserIP();
        if (!in_array($user_ip, $user["allowed_ips"])) {
            return false;
        }
    }

    return $user["nick"];
}

function requestLog(string $method, string $sender): bool {
    R::selectDatabase("arizona_auth");
    $new_log = R::dispense("apilog");
    $new_log->ip = getCurrentUserIP();
    $new_log->sender = $sender;
    $new_log->method = $method;
    $new_log->params = json_encode(@$_POST ?: @$_GET ?: []);
    return R::store($new_log) ? true : false;
}

function generateRandomKey(int $length = 20): string {
    $chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    return substr(str_shuffle(str_repeat($chars, ceil($length / strlen($chars)))), 0, $length);
}

function isAuthBanned(int $ban_until): bool {
    if ($ban_until < 0) return true;
    if ($ban_until === 0) return false;
    return $ban_until > time();
}

function plural(int $n, array $forms, bool $return_with_number = false): string {
    $result = $return_with_number ? "{$n} " : "";

    $n = abs($n);
    if ($n % 10 == 1 && $n % 100 != 11) {
        return "{$result}{$forms[0]}";
    } elseif ($n % 10 >= 2 && $n % 10 <= 4 && ($n % 100 < 10 || $n % 100 >= 20)) {
        return "{$result}{$forms[1]}";
    } else {
        return "{$result}{$forms[2]}";
    }
}

function VK_getuser(int $vk_id, array $fields = []): bool|array {
    $url = 'https://api.vk.ru/method/users.get?' . http_build_query([ 
        'user_ids' => $vk_id,
        'fields' => implode(",", $fields),
        'access_token' => MAIN_BOT_TOKEN,
        'v' => '5.199'
    ]);

    $ch = curl_init($url);
    if (!$ch) return false;

    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    $response = curl_exec($ch);
    if ($response === false) {
        return false;
    }

    $userInfo = json_decode($response, true);
    if (isset($userInfo['response'][0]['id'])) {
        return $userInfo['response'][0];
    }
    return false;
}

function getServerNameByNumber(int $number): string {
    R::selectDatabase('arizona_auth');
    $server = R::findOne('servers', 'number = ?', [ $number ]);
    return strval(@$server["name"] ?? "Unknown");
}

function getCurrentUserIP(bool $binary = false): string {
    $result = $_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? "0.0.0.0";
    $binaryIP = inet_pton($result);
    if ($binary && $binaryIP !== false) {
        return $binaryIP;
    }
    return $result;
}

function isSampNameValid(string ...$nicks): bool {
    foreach ($nicks as $nick) {
        if (
            !is_string($nick) ||
            is_numeric($nick) ||
            !preg_match("/^[a-zA-Z0-9_\[\]]{1,24}$/", $nick) ||
            preg_match('/^Player_[a-fA-F0-9]{12}$/', $nick)
        ) {
            return false;
        }
    }
    return true;
}

function isAuthTokenValid(string $token): bool {
    return is_string($token) && preg_match("/^[a-zA-Z0-9]{20}$/", $token);
}

function getProjectSettings(int $server_id): array {
    R::selectDatabase('arizona_tools');
    $settings = R::findOne('settings', 'id = 1');
    $settingsKey = match (true) {
        $server_id < 500 || $server_id == 666 => 'arizona',
        $server_id < 2000 => 'rodina',
        default => 'five',
    };
    return json_decode($settings->$settingsKey, true) ?? [];
}

function checkToolsNotifications(object $userinfo, int $server, int $level): null|array {
    R::selectDatabase("arizona_tools");
    $notf_list = R::findAll("notifications", "starttime <= NOW() AND endtime >= NOW()");
    foreach ($notf_list as $notf) {
        $received_users = @json_decode($notf->received, true) ?? [];
        if (in_array($userinfo->id, $received_users))
            continue;

        $servers_list = @json_decode($notf->servers, true);
        if ($servers_list !== null && !in_array($server, $servers_list))
            continue;

        $levels_list = @json_decode($notf->levels, true);
        if ($levels_list !== null && !in_array($level, $levels_list))
            continue;

        $users_list = @json_decode($notf->recipients, true);
        if ($users_list !== null && !in_array($userinfo->id, $users_list))
            continue;

        $received_users[] = $userinfo->id;
        $notf->received = json_encode($received_users, JSON_NUMERIC_CHECK);

        if (R::store($notf)) {
            $vk_name = explode(" ", $userinfo->vk_name);

            $text = str_replace(
                [ "{user_id}", "{vk_name}", "{vk_surname}" ],
                [ $userinfo->id, $vk_name[0] ?? "?", $vk_name[1] ?? "?" ],
                strval($notf->text)
            );

            if (getToolsProject() !== "Arizona") {
                $text = preg_replace('/\{.*?\}/', '', $text);
            }

            return [ 
                "icon" => strval($notf->icon),
                "title" => strval($notf->title),
                "text" => $text
            ];
        }
    }
    return null;
}

function checkToolsAcceptCode(string $nick, int $server): ?array {
    R::selectDatabase('arizona_tools');
    $accept = R::findOne('accepts', 'nick = ? AND server = ? AND received = 0 AND status > 0 ORDER BY id DESC', [ $nick, $server ]);
    if (!$accept) return null;

    $accept->received = 1;
    if (R::store($accept)) {
        return [ 
            'error' => $accept->status == 1 ? 0 : 1,
            'text' => $accept->status == 1
                ? $accept->code
                : "Руководство сервера отказало вам в выдаче аццепта!"
        ];
    }
    return null;
}

function checkToolsAppealAnswers(int $user_id): ?array {
    R::selectDatabase("arizona_tools");
    $appeal = R::findOne("appeals", "user_id = ? AND answer IS NOT NULL AND received = 0", [ $user_id ]);
    if (!$appeal) return null;

    $appeal->received = 1;
    if (R::store($appeal)) {
        return [ 
            "q" => $appeal->question,
            "a" => $appeal->answer,
        ];
    }
    return null;
}

function checkToolsDevMessage(int $user_id): ?array {
    R::selectDatabase("arizona_tools");
    $message = R::findOne("messages", "receiver = ? AND received = 0 AND datetime >= NOW() - INTERVAL 14 DAY", [ $user_id ]);
    if (!$message) return null;

    $message->received = 1;
    if (R::store($message)) {
        return [ 
            "name" => $message->sender ?? "Анонимный разработчик",
            "text" => $message->text,
        ];
    }
    return null;
}

function checkTechAnswers(string $nick, int $server): ?array {
    R::selectDatabase("arizona_bot");
    $checktech = R::findOne('techquestions', 'is_closed = 1 AND is_game = 1 AND is_checked = 0 AND quested = ? AND server = ?', [ $nick, $server ]);
    if (!$checktech) return null;

    $checktech->is_checked = 1;
    if (R::store($checktech)) {
        return [ 
            "q" => $checktech->text,
            "a" => $checktech->closed_text,
        ];
    }
    return null;
}

function VK_sendMessage(int $peer_id, string $message, ?string $keyboard = null, ?float $lat = null, ?float $lon = null, ?string $token = MAIN_BOT_TOKEN): bool|string {
    $url = 'https://api.vk.ru/method/messages.send';
    $params = [ 
        'random_id' => time(),
        'peer_id' => $peer_id,
        'message' => $message,
        'dont_parse_links' => 1,
        'lat' => $lat,
        'long' => $lon,
        'access_token' => $token,
        'v' => '5.199'
    ];

    if ($keyboard) {
        $params['keyboard'] = $keyboard;
    }

    return file_get_contents($url, false, stream_context_create([ 
        'http' => [ 
            'method' => 'POST',
            'header' => 'Content-type: application/x-www-form-urlencoded',
            'content' => http_build_query($params)
        ]
    ]));
}

function getToolsBackupTime(int $auth, string $project): int {
    R::selectDatabase('arizona_auth');
    $result = R::getRow('SELECT `time` FROM `backups` WHERE auth = ? AND project = ?', [ $auth, $project ]);
    if (!$result) return -1;

    $diff_time = time() - strtotime($result['time']);
    return ($diff_time >= 86400 * 180) ? -1 : $diff_time;
}

function getToolsBadges(object $userinfo): array {
    $result = [];
    if (!is_object($userinfo)) {
        return $result;
    }

    $badgesIds = json_decode($userinfo->badges, true) ?: [];
    if (!empty($badgesIds)) {
        R::selectDatabase('arizona_tools');
        $badgesInfo = R::findAll('badges', 'id IN (' . R::genSlots($badgesIds) . ')', $badgesIds);

        R::selectDatabase('arizona_auth');
        $badgeCounts = R::getAll(
            "SELECT badge_id, COUNT(*) AS count
            FROM users
            JOIN JSON_TABLE(
                users.badges,
                '$[*]' COLUMNS (badge_id INT PATH '$')
            ) AS jt
            WHERE jt.badge_id IN (" . implode(',', array_fill(0, count($badgesIds), '?')) . ")
            GROUP BY jt.badge_id",
            $badgesIds
        ) ?: [];

        $badgeCounts = array_column($badgeCounts, 'count', 'badge_id');

        foreach ($badgesInfo as $badge) {
            $count = -1;
            if ($badge->rarity > 1) {
                $count = $badgeCounts[ $badge->id ] ?: 0;
            }

            // TODO: Осталось сделать под мобилку
            $badge_hint = $badge->hint;
            if (isMobile()) {
                $badge_hint = preg_replace('/\{[a-fA-F0-9]{6}\}/', '', $badge_hint);
            }
            if (isRodina() && getToolsVersion() < 60) {
                $badge_hint = preg_replace('/\{(fa:[^}]+)\}\s?/', '', $badge_hint);
            }

            $result[] = [ 
                'id' => $badge->str_id,
                'name' => $badge->name,
                'icon' => $badge->icon,
                'rarity' => $badge->rarity,
                'color' => ctype_xdigit($badge->color) ? hexdec($badge->color) : $badge->color,
                'hint' => $badge_hint,
                'count' => $count,
            ];
        }
    }

    // TODO: Осталось сделать под мобилку
    if (getToolsProject() === "Arizona" && getToolsVersion() >= 140) {
        array_unshift($result, getDayStreakBadge($userinfo));
    } elseif (getToolsProject() === "Rodina" && getToolsVersion() >= 60) {
        array_unshift($result, getDayStreakBadge($userinfo));
    } else {
        // Five and Mobile
        array_unshift($result, getAgeBadge($userinfo));
    }

    return $result;
}

function getAgeBadge(object $userinfo): array {
    $daysCount = intdiv(time() - strtotime($userinfo->created), 86400);
    $daysCountStr = plural($daysCount, [ 'день', 'дня', 'дней' ], true);
    $badgeInfo = [ 'icon' => 'CHESS_PAWN', 'color' => 0xFFFFFF ];
    $dailyCond = [ 
        120 => [ 'icon' => 'CROWN', 'color' => 0xFFD700 ],
        90 => [ 'icon' => 'CHESS_KNIGHT', 'color' => 0xFF2E2E ],
        60 => [ 'icon' => 'CHESS_ROOK', 'color' => 0x7FFF00 ],
        30 => [ 'icon' => 'CHESS_BISHOP', 'color' => 0x00FFFF ],
    ];

    foreach ($dailyCond as $days => $data) {
        if ($daysCount >= $days) {
            $badgeInfo = $data;
            break;
        }
    }

    $badge = [ 
        'id' => -1,
        'name' => "Пользователь Zeno Tools",
        'icon' => $badgeInfo['icon'],
        'rarity' => 4,
        'color' => $badgeInfo['color'],
        'hint' => "Вы уже {$daysCountStr} c Zeno Tools!",
        'count' => $userinfo->id
    ];

    return $badge;
}

function getDayStreakBadge(object $userinfo): array {
    $daysHelp = [];
    $daysHelpIdx = 0;
    $streakColor = "AAAAAA";
    $streakColors = [ 
        1 => [ "день", "AAAAAA" ],
        3 => [ "дня", "FFA800" ],
        10 => [ "дней", "FF6C2D" ],
        30 => [ "дней", "009FFF" ],
        60 => [ "дней", "C766FF" ],
        100 => [ "дней", "FF4F4F" ],
        200 => [ "дней", "30FF80" ],
        1000 => [ "дней", "FFE4EC:FFD1DC:FFB7D5" ]
    ];

    $dayStreakStr = plural(
        $userinfo->day_streak,
        [ 'день', 'дня', 'дней' ],
        true
    );

    foreach ($streakColors as $days => $data) {
        $hex = $userinfo->day_streak_max >= $days ? $data[1] : "FFFFFF55";
        $fa = $days == 1000 ? "INFINITY" : "FIRE";
        $daysHelp[] = "{{$hex}}{fa:{$fa}}{EEEEEE} = {$days} $data[0]";

        if ($userinfo->day_streak >= $days) {
            $daysHelpIdx = array_key_last($daysHelp);
            $streakColor = $data[1];
        }
    }
    $daysHelp[ $daysHelpIdx ] .= " {AAAAAA}(текущий)";

    $badge = [ 
        'id' => "day_streak",
        'name' => "Ежедневный вход",
        'icon' => $userinfo->day_streak >= 1000 ? "INFINITY" : "FIRE",
        'rarity' => 4,
        'color' => ctype_xdigit($streakColor) ? hexdec($streakColor) : $streakColor,
        'hint' => implode("\n", [ 
            "Вы уже {{$streakColor}}{$dayStreakStr}{AAAAAA} подряд вы играете с Zeno Tools!",
            " ",
            "Заходите в игру каждый день, чтобы улучшать свой огонёк",
            "Если пропустите хотя-бы один день - прогресс сбросится",
            "Прогресс обновляется в полночь по серверному времени",
            " ",
            implode("\n", $daysHelp),
            " ",
            "При достижении отметки в 200 дней, ваш ник начнёт",
            "светиться в админ-чекере и это будут видеть все",
        ]),
        'count' => $userinfo->day_streak,
        'count_max' => $userinfo->day_streak_max
    ];

    return $badge;
}

function cacheUserAvatar(string $source_url, int $user_id): string {
    if ($user_id !== 3) {
        return DEFAULT_USER_AVATAR_URL;
    }

    $user_id = (int) $user_id;
    $directory = ROOT_DIR . "/img/auth/avatars";

    if (!is_dir($directory) && !mkdir($directory, 0777, true)) {
        error_log("Не удалось создать директорию для аватаров: {$directory}");
        return DEFAULT_USER_AVATAR_URL;
    }

    $path = "{$directory}/{$user_id}.jpg";
    $imageData = fetchRemoteFile($source_url);

    if (!$imageData || file_put_contents($path, $imageData) === false) {
        error_log("Не удалось загрузить или сохранить аватар пользователя {$user_id} с URL: {$source_url}");
        return DEFAULT_USER_AVATAR_URL;
    }

    return AVATAR_BASE_URL . "/{$user_id}.jpg";
}

function fetchRemoteFile(string $url): ?string {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_CONNECTTIMEOUT => 3,
        CURLOPT_TIMEOUT => 5,
    ]);

    $data = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);

    if ($httpCode === 200 && $data !== false) {
        return $data;
    }

    if ($curlError) {
        error_log("fetchRemoteFile error: {$curlError}, URL: {$url}");
    }

    return null;
}

function checkIP(string $ip, array|int $fields = [ "status", "country", "city", "lat", "lon", "as" ], string $lang = "ru"): array {
    if (is_array($fields)) $fields = implode(",", $fields);
    $url = "http://ip-api.com/json/{$ip}?fields={$fields}&lang={$lang}";

    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 3);
    curl_setopt($ch, CURLOPT_TIMEOUT, 5);
    $response = curl_exec($ch);
    $error = curl_errno($ch);

    if ($error) {
        return [ 
            "status" => "error",
            "message" => "CURL error: " . curl_strerror($error),
        ];
    }

    $data = json_decode($response, true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        return [ 
            "status" => "error",
            "message" => "JSON decoding error: " . json_last_error_msg(),
        ];
    }

    return $data;
}

function distanceInfo(float $lat_1 = 0.0, float $lon_1 = 0.0, float $lat_2 = 0.0, float $lon_2 = 0.0): string {
    $radius_earth = 6371;

    $lat_1 = deg2rad($lat_1);
    $lon_1 = deg2rad($lon_1);
    $lat_2 = deg2rad($lat_2);
    $lon_2 = deg2rad($lon_2);

    $delta_lat = $lat_2 - $lat_1;
    $delta_lon = $lon_2 - $lon_1;
    $haversine = sin($delta_lat / 2) ** 2 + cos($lat_1) * cos($lat_2) * sin($delta_lon / 2) ** 2;
    $distance = 2 * $radius_earth * asin(sqrt($haversine));

    return number_format($distance, 2, '.', '') . ' км.';
}

function userHasBadge(array $badges, string $str_id): bool {
    foreach ($badges as $badge) {
        if ($badge['id'] === $str_id) {
            return true;
        }
    }
    return false;
}

function saveLogin(int $auth_id, string $nick, int $server, int $serial, string $ip): bool {
    R::selectDatabase('arizona_tools');
    $new_log = R::dispense('logins');
    $new_log->auth_id = $auth_id;
    $new_log->nick = $nick;
    $new_log->server = $server;
    if ($serial > 0) {
        $new_log->serial = $serial;
    }
    $binaryIP = inet_pton($ip);
    if ($binaryIP !== false) {
        $new_log->ip = $binaryIP;
    }
    return (bool) R::store($new_log);
}

enum BadgeAction {
    case OK;
    case ERROR;
    case ALREADY_EXISTED;
    case USER_NOT_FOUND;
}

function giveToolsBadge(mixed $user, int $badge_id): BadgeAction {
    R::selectDatabase("arizona_auth");
    if (is_int($user)) {
        $user = R::findOne("users", "vk_id = ?", [ $user ]);
    }
    
    if (is_object($user)) {
        $user_badges = json_decode($user["badges"]) ?? [];
        if (!in_array($badge_id, $user_badges)) {
            $user_badges[] = $badge_id;
            $user->badges = json_encode(array_values($user_badges), JSON_NUMERIC_CHECK);
            return R::store($user) ? BadgeAction::OK : BadgeAction::ERROR;
        }
        return BadgeAction::ALREADY_EXISTED;
    }
    return BadgeAction::USER_NOT_FOUND;
}

function takeToolsBadge(mixed $user, int $badge_id): BadgeAction {
    R::selectDatabase("arizona_auth");
    if (is_int($user)) {
        $user = R::findOne("users", "vk_id = ?", [ $user ]);
    }

    if (is_object($user)) {
        $user_badges = json_decode($user["badges"]) ?? [];
        $index = array_search($badge_id, $user_badges);
        if ($index !== false) {
            unset($user_badges[ $index ]);
            $user->badges = json_encode(array_values($user_badges), JSON_NUMERIC_CHECK);
            return R::store($user) ? BadgeAction::OK : BadgeAction::ERROR;
        }
        return BadgeAction::ALREADY_EXISTED;
    }
    return BadgeAction::USER_NOT_FOUND;
}

// IPv6-адрес у клиента может регулярно меняться (его временная часть в конце)
// Эта функция возвращает нормализованный IPv6-префикс для игнорирования временной части адреса при проверках
function normalizeIPv6Prefix(string $ip, int $prefixLength = 64): ?string {
    if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6) === false) {
        return null;
    }

    $bin = inet_pton($ip);
    $bytes = $prefixLength >> 3;
    $bits = $prefixLength & 7;

    $prefix = substr($bin, 0, $bytes);
    if ($bits > 0) {
        $mask = chr((~(0xFF >> $bits)) & 0xFF);
        $prefix .= $bin[$bytes] & $mask;
    }

    return inet_ntop(str_pad($prefix, 16, "\0"));
}

function checkUserinfo(?object $userinfo, bool $check_ip = true, bool $strict_mode = false): void {
    if (!is_object($userinfo)) {
        sendResponse(false, 666, "Ключ авторизации устарел или не существует", [], JSON_DEFAULT_FLAGS, $strict_mode ? 401 : 200);
    } else {
        if ($userinfo->vk_id == GUEST_FIVE_ID) { // Гостевой аккаунт Arizona V
            $check_ip = false;
        }
        
        if (isAuthBanned($userinfo->ban_until)) {
            sendResponse(false, 666, "Доступ к вашему аккаунту заблокирован!", [ 
                "reason" => $userinfo->ban_reason,
                "until" => $userinfo->ban_until
            ], JSON_DEFAULT_FLAGS, $strict_mode ? 403 : 200);
        } elseif (!$userinfo->login || (!getenv("ZENO_SITE") && !$userinfo->ds_id) || !$userinfo->vk_id) {
            sendResponse(false, 666, "Закончите регистрацию на сайте https://auth.arztools.tech/", [], JSON_DEFAULT_FLAGS, $strict_mode ? 401 : 200);
        } elseif ($check_ip) {
            $curr_ip = getCurrentUserIP();
            if (filter_var($curr_ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6)) {
                $curr_ip = normalizeIPv6Prefix($curr_ip);
            }
            
            $last_ip = $userinfo->last_ip;
            if (filter_var($last_ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6)) {
                $last_ip = normalizeIPv6Prefix($last_ip);
            }
            
            if ($curr_ip !== $curr_ip) {
                sendResponse(false, 666, "Запрос не выполнен, попробуйте перезагрузить скрипт..", [], JSON_DEFAULT_FLAGS, $strict_mode ? 400 : 200);
            }
        }
    }
}

function checkAdmininfo(?object $admininfo, int $need_access = 0): void {
    if (!is_object($admininfo)) {
        sendResponse(false, 666, "Вы не зарегистрированы на Zeno Tools", [], JSON_DEFAULT_FLAGS, 401);
    } else {
        if ($admininfo->access < $need_access || $admininfo->accept === 0) {
            sendResponse(false, 666, "Доступ запрещён", [], JSON_DEFAULT_FLAGS, 403);
        }
    }
}

function curl_request(string $url, array $params): bool|string {
    $curl = curl_init();
    curl_setopt_array($curl, [ 
        CURLOPT_URL => $url,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query($params),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [ "Content-Type: application/x-www-form-urlencoded" ],
    ]);

    $response = curl_exec($curl);

    return $response;
}

function getFlagEmojiByCountry(string $country): string {
    $emoji_flags = [ 
        "Россия" => "🇷🇺",
        "Казахстан" => "🇰🇿",
        "Беларусь" => "🇧🇾",
        "Украина" => "🇺🇦",
        "Монголия" => "🇲🇳",
        "Грузия" => "🇬🇪",
        "Азербайджан" => "🇦🇿",
        "Таджикистан" => "🇹🇯",
        "Бразилия" => "🇧🇷",
        "Литва" => "🇱🇹",
        "Латвия" => "🇱🇻",
        "Эстония" => "🇪🇪",
        "Армения" => "🇦🇲",
        "Канада" => "🇨🇦",
        "Андорра" => "🇦🇩",
        "ОАЭ" => "🇦🇪",
        "Афганистан" => "🇦🇫",
        "Кипр" => "🇨🇾",
        "Австралия" => "🇦🇺",
        "Австрия" => "🇦🇹",
        "Самоа" => "🇼🇸",
        "Багамы" => "🇧🇸",
        "Боливия" => "🇧🇴",
        "Босния и Герцеговина" => "🇧🇦",
        "Китай" => "🇨🇳",
        "Коста-Рика" => "🇨🇷",
        "Болгария" => "🇧🇬",
        "Чехия" => "🇨🇿",
        "Бельгия" => "🇧🇪",
        "Бангладеш" => "🇧🇩",
        "Куба" => "🇨🇺",
        "Остров Рождества" => "🇨🇽",
        "Конго" => "🇨🇬",
        "Германия" => "🇩🇪",
        "Швейцария" => "🇨🇭",
        "Испания" => "🇪🇸",
        "Финляндия" => "🇫🇮",
        "Эфиопия" => "🇪🇹",
        "Египет" => "🇪🇬",
        "Эквадор" => "🇪🇨",
        "Алжир" => "🇩🇿",
        "Доминиканская Республика" => "🇩🇴",
        "Дания" => "🇩🇰",
        "Франция" => "🇫🇷",
        "Гренландия" => "🇬🇱",
        "Гватемала" => "🇬🇹",
        "Гаити" => "🇭🇹",
        "Гондурас" => "🇭🇳",
        "Гвинея" => "🇬🇳",
        "Исландия" => "🇮🇸",
        "Иран" => "🇮🇷",
        "Ирак" => "🇮🇶",
        "Северная Корея" => "🇰🇵",
        "Южная Корея" => "🇰🇷",
        "Молдова" => "🇲🇩",
        "Мозамбик" => "🇲🇿",
        "Перу" => "🇵🇪",
        "Румыния" => "🇷🇴",
        "Сербия" => "🇷🇸",
        "Намибия" => "🇳🇦",
        "Новая Гвинея" => "🇵🇬",
        "Руанда" => "🇷🇼",
        "Сейшельские острова" => "🇸🇨",
        "Зимбабве" => "🇿🇼",
        "Словакия" => "🇸🇰",
        "Тайвань" => "🇹🇼",
        "Словения" => "🇸🇮",
        "Швеция" => "🇸🇪",
        "Туркмения" => "🇹🇲",
        "Тунис" => "🇹🇳",
        "Турция" => "🇹🇷",
        "Узбекистан" => "🇺🇿",
        "Уругвай" => "🇺🇾",
        "США" => "🇺🇸",
        "Ватикан" => "🇻🇦",
        "Венесуэла" => "🇻🇪",
        "Замбия" => "🇿🇲"
    ];

    return @$emoji_flags[ $country ] ?? "🏳️";
}

function compareIPsByOctets(string $ip1, string $ip2, int $octets = 4): bool {
    if (
        !filter_var($ip1, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) ||
        !filter_var($ip2, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)
    ) {
        return $ip1 === $ip2;
    }

    $parts1 = explode('.', $ip1);
    $parts2 = explode('.', $ip2);
    for ( $i = 0; $i < max(1, min($octets, 4)); $i++ ) {
        if ($parts1[ $i ] !== $parts2[ $i ]) {
            return false;
        }
    }
    return true;
}

function isRequestFromLocalhost(): bool {
    return getCurrentUserIP() === LOCALHOST_ADDRESS;
}

function allowRequestMethods(array $allowedMethods): void {
    foreach ($allowedMethods as $method) {
        if (strcasecmp($method, $_SERVER["REQUEST_METHOD"]) === 0) {
            return;
        }
    }
    sendResponse(false, 405, "Недоступно с методом {$_SERVER["REQUEST_METHOD"]}", [], JSON_DEFAULT_FLAGS, 405);
}

function allowUserAgent(string $route): void {
    if (!str_starts_with($route, "routes/tools")) {
        return;
    }

    $ua = $_SERVER["HTTP_USER_AGENT"] ?? "";
    if (!preg_match("/^(Arizona|Rodina|Five|MobileA)-\d+$/", $ua)) {
        debugLog("Warning: Unknown User-Agent '{$_SERVER["HTTP_USER_AGENT"]}' for URI: {$_SERVER["REQUEST_URI"]} | IP: " . getCurrentUserIP());
        sendResponse(false, 403, "Доступ запрещён", [], JSON_DEFAULT_FLAGS, 403);
    }
}

function zipFolder(string $folderPath, string $zipPath): bool {
    $zip = new ZipArchive();
    if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
        return false;
    }

    $folderPath = realpath($folderPath);
    if (!is_dir($folderPath)) {
        return false;
    }

    $files = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($folderPath, RecursiveDirectoryIterator::SKIP_DOTS),
        RecursiveIteratorIterator::SELF_FIRST
    );

    foreach ($files as $file) {
        $filePath = $file->getRealPath();
        $relativePath = substr($filePath, strlen($folderPath) + 1);

        if ($file->isDir()) {
            $zip->addEmptyDir($relativePath);
        } else {
            $zip->addFile($filePath, $relativePath);
        }
    }

    return $zip->close();
}

function vice_nick(int $server_id, string $nick): string {
    $server_number = $server_id % 100;
    if ($server_id >= 100 && $server_id < 200) {
        $str_id = sprintf("M%d", $server_number);
    } else {
        $str_id = sprintf("%02d", $server_number);
    }
    return "[{$str_id}]{$nick}";
}

function debugLog(mixed ...$data): bool {
    $date = date("Y-m-d H:i:s");
    $formattedData = implode(' ', array_map(fn($d) => is_scalar($d) ? $d : print_r($d, true), $data));
    $message = "[{$date}] [DEBUG] >> {$formattedData}\n";

    if (!file_exists(DEBUG_LOG_PATH)) {
        touch(DEBUG_LOG_PATH);
        chmod(DEBUG_LOG_PATH, 0666);
    }
    return file_put_contents(DEBUG_LOG_PATH, $message, FILE_APPEND) !== false;
}

function extractVersion(string $input): string {
    if (preg_match('/(\d+\.\d+(?:\.\d+)?)/', $input, $match)) {
        return trim($match[1]);
    }
    return trim($input);
}

function getOSInfo(): string {
    $os_name = php_uname("s");
    $arch = php_uname("m");
    $pretty_name = "Unknown";

    if (is_readable("/etc/os-release")) {
        $lines = file("/etc/os-release");
        foreach ($lines as $line) {
            if (strpos($line, "PRETTY_NAME=") === 0) {
                $pretty_name = trim(explode("=", $line, 2)[1], "\" \n");
                break;
            }
        }
    }

    return "$os_name ($pretty_name) $arch";
}

function extractForumMemberId(mixed $url): int|null {
    if (is_string($url) && preg_match('/\/members\/(\d+)\/?$/i', $url, $matches)) {
        return intval($matches[1]);
    }
    return null;
}

function extractDiscordUsername(mixed $input): string|null {
    if (!is_string($input)) return null;

    $username = ltrim($input, '@');
    $hashPos = strpos($username, '#');
    if ($hashPos !== false) {
        $username = substr($username, 0, $hashPos);
    }
    return trim($username);
}

function capitalize(string $input): string {
    if (empty($input)) {
        return $input;
    }
    
    $first_char = mb_strtoupper(mb_substr($input, 0, 1, 'UTF-8'), 'UTF-8');
    $rest = mb_substr($input, 1, null, 'UTF-8');
    return $first_char . $rest;
}

function checkScriptVersion(): void {
    $tools = getToolsProject();
    $version = getToolsVersion();

    if ($tools === "Unknown") {
        sendResponse(false, 666, "Ошибка авторизации, сообщите разработчикам!", [ "code" => 1 ]);
    } elseif ($version === -1) {
        sendResponse(false, 666, "Ошибка авторизации, сообщите разработчикам!", [ "code" => 2 ]);
    }

    $outdated = false;
    switch ($tools) {
        case 'Arizona':
            $outdated = $version < 166;
            break;
        case 'MobileA':
            $outdated = $version < 28;
            break;
        case 'Rodina':
            $outdated = $version < 52;
            break;
        case 'Five':
            $outdated = false;
            break;
        default:
            sendResponse(false, 666, "Ошибка авторизации, сообщите разработчикам!", [ "code" => 3 ]);
            break;
    }

    if ($outdated) {
        sendResponse(false, 666, "Ваша версия (v{$version}) устарела, обновите скрипт!");
    }
}

function getAdminsSiteData(?object $server, array $users, string $self_nick): array {
    if (isFive() || isMobile()) {
        return [];
    }

    $data = [
        "connected" => (bool) $server?->connected,
        "accepter"  => $server?->acceptnick,
        "admin_tag" => "",
        "limits" => [
            "reprs" => (int) $server?->reprimands,
            "warns" => (int) $server?->warns,
            "cmpls" => (int) $server?->jb,
        ],
        "staff" => [],
    ];

    if ($data["connected"]) {
        $staff = [];

        foreach ($users as $admin) {
            $staff[$admin["nick"]] = [
                "post"  => (string) $admin["post"],
                "name"  => (string) $admin["realname"],
                "level" => (int) $admin["lvl"],
                "reprs" => (int) $admin["reprimands"],
                "warns" => (int) $admin["warns"],
                "cmpls" => (int) $admin["jb"],
            ];

            if ($self_nick === $admin["nick"]) {
                $data["admin_tag"] = $admin["prefix"];
            }
        }

        $data["staff"] = array_replace(SPECIAL_ADMINS_STAFF, $staff);
    }

    return $data;
}
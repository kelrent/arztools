<?php

function protectRequire(mixed $string): string
{
    $string = str_replace('%', '', $string);
    $string = str_replace('../', '', $string);
    $string = str_replace('//', '', $string);
    $string = str_replace('.', '', $string);
    return str_replace(' ', '', $string);
}

function CheckSplitUrl(array $array, mixed $index): mixed
{
    if (isset($array[$index]))
        return $array[$index];
    return false;
}

function SplitDomain(): array
{
    return explode('.', $_SERVER['HTTP_HOST']);
}

function GetSiteName(): string
{
    return SplitDomain()[0];
}

function GetSiteDomain(): string
{
    return SplitDomain()[1];
}

function GetSiteZone(): string
{
    return SplitDomain()[2];
}

function SplitUrl(): array
{
    $tmp = str_replace('https://', '', $_SERVER['REQUEST_URI']);
    $tmp = str_replace('http://', '', $tmp);
    return explode('/', $tmp);
}

function arz_redirect(mixed $url, bool $final = false)
{
    $tmp = '<script>location.href = "' . $url . '"</script>';
    echo $tmp;

    if ($final)
        exit();

    return $tmp;
}

function arz_get_exit(mixed $reason = '', $button = true): void
{
    $force_msg = $reason;
    $force_button = $button;

    ob_start();

    require(__DIR__ . '/app/pages/force_lock.php');

    $_HTML = ob_get_clean();

    require(__DIR__ . '/app/generator/no-auth.php');

    exit();
}

function callVKAPI($access_token, $method, $vk_add_params): array|false
{
    $params['access_token'] = $access_token;
    $params['v'] = '5.131';

    $vk_params = array_merge($vk_add_params, $params);

    $query = http_build_query($vk_params);

    $url = 'https://api.vk.ru/method/' . $method . '?' . $query;

    $curl = curl_init($url);
    curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);

    $json = curl_exec($curl);

    $error = curl_error($curl);
    if ($error)
        return false;

    curl_close($curl);

    $response = json_decode($json, true);
    if (!$response || !isset($response['response']))
        return false;

    return $response['response'];
}

function arz_post_exit($reason)
{
    exit($reason);
}

function arz_session_unset($db): void
{
    $backtrace = debug_backtrace();
    $tmm_back = $backtrace[0]['file'] . ':' . $backtrace[0]['line'];
    endSession($db, $_COOKIE['jwt']);
    setcookie("jwt", "", 1, "/", getenv("ZENO_SITE") ? "" : "." . ARZ_DOMAIN . "." . ARZ_ZONE, false, true);
    session_unset();
}

function saveSession($db, $userId, $token, $browser, $ipAddress): bool
{
    $params = [
        ':user_id' => $userId,
        ':token' => $token,
        ':browser' => $browser,
        ':ip_address' => $ipAddress,
    ];
    $query = "INSERT INTO arizona_auth.sessions (auth, token, browser, ip_address, last_activity) VALUES (:user_id, :token, :browser, :ip_address, NOW())";
    $stmt = $db->prepare($query);
    $stmt->execute($params);
    return true;
}

function createAction($db, $type = 'unknown', $log = [], $site = 'auth', $uid = null): bool
{
    global $_USER_ID;
    $sites = [
        'auth' => 'arizona_auth',
        'warnings' => 'arizona_warnings',
        'admin' => 'arizona_admins'
    ];
    $params = [
        ':gid' => $uid ?? $_USER_ID['id'],
        ':type' => $type,
        ':log' => json_encode($log, JSON_NUMERIC_CHECK | JSON_UNESCAPED_UNICODE)
    ];
    $query = "INSERT INTO " . $sites[$site] . ".actions (auth, type, log) VALUES (:gid, :type, :log)";
    $stmt = $db->prepare($query);
    $stmt->execute($params);
    return true;
}

function endSession($db, $token): bool
{
    $params = [
        ':token' => $token,
    ];

    $query = "DELETE FROM arizona_auth.sessions WHERE token = :token";
    $stmt = $db->prepare($query);
    $stmt->execute($params);

    return true;
}

function updateLastActivity($db, $token): bool
{
    $currentTime = date('Y-m-d H:i:s');

    $params = [
        ':token' => $token
    ];

    $query = "SELECT COUNT(*) FROM arizona_auth.sessions WHERE token = :token";
    $stmt = $db->prepare($query);
    $stmt->execute($params);
    if ($stmt->fetchColumn() > 0) {
        $params = [
            ':currentTime' => $currentTime,
            ':token' => $token
        ];

        $query = "UPDATE arizona_auth.sessions SET last_activity = :currentTime WHERE token = :token";
        $stmt = $db->prepare($query);
        $stmt->execute($params);

        return true;
    }

    return false;
}

function protectXSS($string): string|array
{
    if (is_array($string)) {
        foreach ($string as $key => $val) {
            $string[$key] = htmlspecialchars($val, ENT_QUOTES);
        }

        return $string;
    } else
        return htmlspecialchars($string, ENT_QUOTES);
}

function getIpAddress()
{
    // check for shared internet/ISP IP address
    if (!empty($_SERVER['HTTP_CLIENT_IP']) && validateIpAddress($_SERVER['HTTP_CLIENT_IP'])) {
        return $_SERVER['HTTP_CLIENT_IP'];
    }

    // check for IPs passing through proxies
    if (!empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        // check if multiple IP addresses are used - if so, the first one will be client's IP
        $ipAddresses = explode(',', $_SERVER['HTTP_X_FORWARDED_FOR']);
        foreach ($ipAddresses as $ipAddress) {
            if (validateIpAddress($ipAddress)) {
                return $ipAddress;
            }
        }
    }

    // check for the remote address
    if (validateIpAddress($_SERVER['REMOTE_ADDR'])) {
        return $_SERVER['REMOTE_ADDR'];
    }

    // return an invalid IP address if nothing else works
    return '0.0.0.0';
}

function validateIpAddress($ipAddress): bool
{
    if (filter_var($ipAddress, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4 | FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
        return false;
    }
    return true;
}
// JWT tokens
function jwt_encode($gid, $login, $protect): string
{
    $payload = array(
        "gid" => $gid,
        "protect_key" => $protect,
        "generated" => time(),
    );
    $header = json_encode(["alg" => "HS256", "typ" => "JWT"]);
    $payload = json_encode($payload);
    $base64UrlHeader = base64UrlEncode($header);
    $base64UrlPayload = base64UrlEncode($payload);
    $signature = hash_hmac("sha256", $base64UrlHeader . "." . $base64UrlPayload, SALT, true);
    $base64UrlSignature = base64UrlEncode($signature);
    $jwt = $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
    return $jwt;
}

function jwt_decode($jwt)
{
    $jwtParts = explode(".", $jwt);

    if (count($jwtParts) === 3) {
        $header = base64UrlDecode($jwtParts[0]);
        $payload = base64UrlDecode($jwtParts[1]);
        $signature = base64UrlDecode($jwtParts[2]);

        $validSignature = hash_hmac("sha256", $jwtParts[0] . "." . $jwtParts[1], SALT, true);

        if ($signature === $validSignature) {
            $payloadData = json_decode($payload, true);

            if (json_last_error() === JSON_ERROR_NONE) {
                return $payloadData;
            }
        }
    }

    return false;
}


function base64UrlDecode($data): bool|string
{
    $base64Url = strtr($data, "-_", "+/");
    $base64 = base64_decode($base64Url);
    return $base64;
}

function base64UrlEncode($data): string
{
    $base64 = base64_encode($data);
    $base64Url = strtr($base64, "+/", "-_");
    return rtrim($base64Url, "=");
}

function getFullBrowserName($userAgent): string
{
    $browser = "Unknown";

    if (preg_match('/MSIE|Trident|Edg/i', $userAgent) && !preg_match('/Opera/i', $userAgent)) {
        $browser = 'Edge';
    } elseif (preg_match('/YaBrowser/i', $userAgent)) {
        $browser = 'Yandex Browser';
    } elseif (preg_match('/Opera|OPR/i', $userAgent)) {
        $browser = 'Opera';
    } elseif (preg_match('/Firefox/i', $userAgent)) {
        $browser = 'Firefox';
    } elseif (preg_match('/Chrome/i', $userAgent)) {
        $browser = 'Google Chrome';
    } elseif (preg_match('/Safari/i', $userAgent)) {
        $browser = 'Safari';
    } elseif (preg_match('/Edge/i', $userAgent)) {
        $browser = 'Edge';
    } elseif (preg_match('/Android/i', $userAgent)) {
        $browser = 'Android Browser';
    } elseif (preg_match('/UCBrowser/i', $userAgent)) {
        $browser = 'UC Browser';
    }

    return $browser;
}

function isMobileDevice($userAgent): bool
{
    $mobileKeywords = array(
        'android',
        'webos',
        'iphone',
        'ipod',
        'blackberry',
        'windows phone',
        'nokia',
        'opera mini',
        'sony',
        'iemobile',
        'motorola'
    );

    $userAgent = strtolower($userAgent);

    foreach ($mobileKeywords as $keyword) {
        if (strpos($userAgent, $keyword) !== false) {
            return true;
        }
    }

    return false;
}

function getUserIdFromRequest(): int
{
    global $_USER;
    return isset($_GET['user']) ? (int) $_GET['user'] : $_USER['id'];
}

function checkUserAccess(int $user): void
{
    global $_USER;
    if ($_USER['id'] !== $user && !$_USER['is_staff']) {
        arz_post_exit('Доступ запрещён');
    }
}

function getIPDetails(string $ip): ?array
{
    $url = "http://ip-api.com/json/{$ip}?fields=status,message,country,countryCode,region,regionName,city,zip,lat,lon,timezone,isp,org,as,mobile,proxy,hosting&lang=ru";

    $curl = curl_init($url);
    curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
    $response = curl_exec($curl);
    curl_close($curl);

    $data = json_decode($response, true);
    return $data['status'] === 'success' ? $data : null;
}

function ProtectString($encrypt, $key = SALT): string
{
    return openssl_encrypt($encrypt, 'aes256', $key, 0, 'as123#$^2ahsvd23');
}

function DecryptString($decrypt, $key = SALT): bool|string
{
    return openssl_decrypt($decrypt, 'aes256', $key, 0, 'as123#$^2ahsvd23');
}

function generateRandomKey($length = 20)
{
    $characters = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    $key = '';
    $charactersLength = strlen($characters);

    for ($i = 0; $i < $length; $i++) {
        $key .= $characters[random_int(0, $charactersLength - 1)];
    }

    return $key;
}

function createLog()
{
    global $_USER_ID;
    global $_ACTION;
    global $_SERVER;
    global $_SITE_BD;
    global $_USER;

    $query = "INSERT INTO `site_logs` (`login`,`auth`,`action`,`ip`,`user_agent`,`post_array`,`get_array`,`user_info`,`ru_action`,`record_id`,`server`,`request_uri`,`session_id`,`request_method`,`domain`)
            VALUES (:login, :gid, :action, :ip, :user_agent, :post_array, :get_array, :user_info, :ru_action, :record_id, :server, :request_uri, :session_id, :request_method, :domain)";

    $params = [
        ':login' => @$_USER_ID['login'],
        ':gid' => @$_USER_ID['id'],
        ':action' => $_ACTION,
        ':ip' => getIpAddress(),
        ':user_agent' => $_SERVER['HTTP_USER_AGENT'],
        ':post_array' => ProtectString(getenv('ZENO_SITE') ? '{}' : json_encode(@$_POST)),
        ':get_array' => ProtectString(getenv('ZENO_SITE') ? '{}' : json_encode(@$_GET)),
        ':user_info' => getenv('ZENO_SITE') ? '{}' : json_encode($_USER),
        ':ru_action' => 'no',
        ':record_id' => 0,
        ':server' => $_USER['server'] ?? -1,
        ':request_uri' => getenv('ZENO_SITE') ? explode('?', $_SERVER['REQUEST_URI'])[0] : $_SERVER['REQUEST_URI'],
        ':session_id' => getenv('ZENO_SITE') ? '' : @session_id(),
        ':request_method' => ARZ_REQUEST_METHOD,
        ':domain' => $_SERVER['SERVER_NAME']
    ];

    $stmt = $_SITE_BD->prepare($query);
    if ($stmt) {
        $stmt->execute($params);
    }
}

function serverList()
{
    global $DB;

    $query = "SELECT * FROM `arizona_auth`.`servers`";
    $stmt = $DB->prepare($query);
    if ($stmt) {
        $stmt->execute();
        $servers = $stmt->fetchAll(PDO::FETCH_ASSOC);
    } else {
        $servers = [];
    }

    $serverList = [];

    foreach ($servers as $server) {
        $serverList[$server['number']] = $server['name'];
    }

    return $serverList;
}

function get_users(): array
{
    global $DB;
    $stmt = $DB->prepare("SELECT * FROM `arizona_auth`.`users`");
    if ($stmt) {
        $stmt->execute();
        return $stmt->fetchAll();
    }
    return [];
}

function cacheUserAvatar(string $source_url, int $user_id): bool
{
    if (empty($source_url) || basename($source_url) === "camera_200.png") {
        return false;
    }
    
    $avatarDir = "/var/www/admin/data/api.arztools.tech/img/auth/avatars";
    $path = "{$avatarDir}/{$user_id}.jpg";

    if (!is_dir($avatarDir)) {
        mkdir($avatarDir, 0775, true);
    }

    // Загружаем изображение
    $imageData = @file_get_contents($source_url);
    if (!$imageData) {
        return false;
    }

    // Создаем изображение из данных
    $image = @imagecreatefromstring($imageData);
    if (!$image) {
        return false;
    }

    // Конвертируем в RGB (на случай PNG с прозрачностью)
    $width = imagesx($image);
    $height = imagesy($image);
    $jpg = imagecreatetruecolor($width, $height);
    
    // Заполняем белым фоном
    $white = imagecolorallocate($jpg, 255, 255, 255);
    imagefill($jpg, 0, 0, $white);
    
    // Копируем изображение
    imagecopy($jpg, $image, 0, 0, 0, 0, $width, $height);
    
    // Сохраняем как JPG
    $result = @imagejpeg($jpg, $path, 90);
    
    // Освобождаем память
    imagedestroy($image);
    imagedestroy($jpg);
    
    return $result;
}

function getVKAvatarURL(int $vk_id): string|false
{
    $url = "https://api.vk.ru/method/users.get?user_ids={$vk_id}&fields=photo_200&v=5.131";
    
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 5);
    
    $response = curl_exec($ch);
    $error = curl_error($ch);
    curl_close($ch);
    
    if ($error) {
        return false;
    }
    
    $data = json_decode($response, true);
    if (!isset($data['response'][0]['photo_200'])) {
        return false;
    }
    
    return $data['response'][0]['photo_200'];
}

function getToolsOnline($period = '-1 day', $floor = 1): int
{
    global $DB;

    $time = date('Y-m-d H:i:s', strtotime($period));
    $stmt = $DB->prepare("SELECT * FROM arizona_tools.users WHERE `updated` >= :time");
    if ($stmt) {
        $stmt->execute([
            ':time' => $time,
        ]);
        $result = $stmt->fetchAll(PDO::FETCH_ASSOC);
    } else {
        $result = [];
    }

    return (int) (count($result) / $floor) * $floor;
}


function checkSocialNetworkAvailability($db, $vk_id, $discord_id): array
{
    $errors = [];
    
    if ($vk_id) {
        $stmt = $db->prepare("SELECT `login`,`id` FROM `users` WHERE `vk_id` = :vk_id");
        if ($stmt) {
            $stmt->execute([':vk_id' => $vk_id]);
            $vk_exists = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($vk_exists) {
                $errors[] = 'VK уже привязан к аккаунту ' . $vk_exists['login'] . ' [#' . $vk_exists['id'] . ']';
            }
        }
    }
    
    if ($discord_id) {
        $stmt = $db->prepare("SELECT `login`,`id` FROM `users` WHERE `ds_id` = :ds_id");
        if ($stmt) {
            $stmt->execute([':ds_id' => $discord_id]);
            $discord_exists = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($discord_exists) {
                $errors[] = 'Discord уже привязан к аккаунту ' . $discord_exists['login'] . ' [#' . $discord_exists['id'] . ']';
            }
        }
    }
    
    return $errors;
}

function validateRegistrationData($login, $password): array
{
    $errors = [];
    
    if (str_contains($login, ' ')) {
        $errors[] = 'Нельзя использовать пробелы в логине';
    }
    
    if (!preg_match('/^[a-zA-Z0-9_.]{3,32}$/', $login)) {
        $errors[] = 'Логин должен состоять из английских букв, цифр и символа нижнего подчеркивания';
    }
    
    if (strlen($password) < 8) {
        $errors[] = 'Пароль должен содержать минимум 8 символов';
    }
    
    return $errors;
}
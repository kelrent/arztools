<?php
error_reporting(E_ALL);
ini_set("display_errors", "0");
ini_set("log_errors", "1");
ini_set("error_log", __DIR__ . "/logs/php-errors.log");

set_error_handler(function ($severity, $message, $file, $line): void {
    if (!(error_reporting() & $severity)) {
        return;
    }
    throw new ErrorException($message, 0, $severity, $file, $line);
});

register_shutdown_function(function (): void {
    $error = error_get_last();
    if ($error !== null && in_array($error['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR])) {
        require __DIR__ . "/routes/errors/internal.php";
        $exception = new ErrorException($error['message'], 0, $error['type'], $error['file'], $error['line']);
        internal_error_handler($exception);
    }
});

const ROUTES = [
    // Zeno Tools API
    "/auth"             => ["path" => "routes/tools/auth.php", "methods" => ["POST"]],
    "/updateInfo"       => ["path" => "routes/tools/update.php", "methods" => ["POST"]],
    "/reptools"         => ["path" => "routes/tools/appeals.php", "methods" => ["POST"]],
    "/is_tools"         => ["path" => "routes/tools/is.php", "methods" => ["POST"]],
    "/backup"           => ["path" => "routes/tools/backups.php", "methods" => ["POST"]],
    "/tech"             => ["path" => "routes/tools/tech.php", "methods" => ["POST"]],
    "/accept"           => ["path" => "routes/tools/accept.php", "methods" => ["POST"]],
    "/spcarall"         => ["path" => "routes/tools/spcarall.php", "methods" => ["POST"]],
    "/ao"               => ["path" => "routes/tools/ao.php", "methods" => ["POST"]],
    "/gettime"          => ["path" => "routes/tools/get_time.php", "methods" => ["POST"]],
    "/chatinfo"         => ["path" => "routes/tools/vk_chat.php", "methods" => ["POST"]],
    "/translate"        => ["path" => "routes/tools/translate.php", "methods" => ["POST"]],
    "/save_report"      => ["path" => "routes/tools/save_report.php", "methods" => ["POST"]],
    "/vice_info"        => ["path" => "routes/tools/vice_info.php", "methods" => ["POST"]],

    // Zeno Tools API
    "/admins/users"     => ["path" => "routes/admins/users.php", "methods" => ["POST"]],

    // Tech Section API
    "/tech/fullinfo"    => ["path" => "routes/tech/fullinfo.php", "methods" => ["GET"]],
    "/tech/online"      => ["path" => "routes/tech/online.php", "methods" => ["GET"]],

    // Global API
    "/"                 => ["path" => "routes/global/welcome.php", "methods" => ["GET", "POST"]],
    "/user_avatar"      => ["path" => "routes/global/user_avatar.php", "methods" => ["GET"]],
    "/badge_users"      => ["path" => "routes/global/badge_owners.php", "methods" => ["POST"]],
    "/badges"           => ["path" => "routes/global/badge_change.php", "methods" => ["POST"]],
    "/samp_query"       => ["path" => "routes/global/samp_query.php", "methods" => ["GET"]],
    "/login_info"       => ["path" => "routes/global/login_info.php", "methods" => ["POST"]],
    "/tools_files"      => ["path" => "routes/global/tools_files.php", "methods" => ["GET"]],
    "/statistics"       => ["path" => "routes/global/statistics.php", "methods" => ["GET"]],
    "/is_admin_by_vk"   => ["path" => "routes/global/is_admin_by_vk.php", "methods" => ["GET"]],
    "/download"         => ["path" => "routes/global/download.php", "methods" => ["GET"]],
    "/get_replay"       => ["path" => "routes/global/replay.php", "methods" => ["GET"]],

    // Developer API
    "/client_info"      => ["path" => "routes/dev/client_info.php", "methods" => ["GET"]],
    "/check_mail"       => ["path" => "routes/dev/check_mail.php", "methods" => ["GET"]],
    "/status"           => ["path" => "routes/dev/status.php", "methods" => ["GET"]],
    "/debug"            => ["path" => "routes/dev/debug.php", "methods" => ["GET"]],

    "/new_accept"       => ["path" => "routes/dev/new_accept.php", "methods" => ["GET", "POST"]],
];

try {
    require (getenv('ZENO_SITE') ? __DIR__.'/../local/api-env.php' : __DIR__.'/config/envs.php');
    require __DIR__ . "/lib/rb.php";
    require __DIR__ . "/lib/redis.php";
    require __DIR__ . "/util/functions.php";

    if (MAINTENANCE_BREAK) {
        sendResponse(false, 666, "Ведутся технические работы, попробуйте позже..", [], JSON_DEFAULT_FLAGS);
    }

    try {
        foreach (DB_NAMES as $db_key => $db_name) {
            R::addDatabase(
                $db_key,
                "mysql:host=127.0.0.1;dbname={$db_name};charset=utf8mb4",
                DB_LOGIN,
                DB_PASSWORD
            );
        }

        R::selectDatabase(array_key_first(DB_NAMES));
        if (!R::testConnection()) {
            throw new Exception("Соединение не установлено");
        }
    } catch (Exception $e) {
        sendResponse(false, 666, "Ошибка на стороне сервера, попробуйте позже..", [], JSON_DEFAULT_FLAGS, 500);
    }

    $path = $_SERVER["REQUEST_URI"];
    $pos = strpos($path, "?");
    if ($pos !== false) {
        $path = substr($path, 0, $pos);
    }

    if (array_key_exists($path, ROUTES)) {
        $route = ROUTES[$path];
        if (file_exists($route["path"])) {
            allowRequestMethods($route["methods"]);
            allowUserAgent($route["path"]);
            require __DIR__ . "/" . $route["path"];
        } else {
            throw new Exception("Route file does not exist");
        }
        throw new Exception("Didn't respond");
    } else {
        require __DIR__ . "/routes/errors/not_found.php";
        not_found_handler();
    }
} catch (Exception $e) {
    require __DIR__ . "/routes/errors/internal.php";
    internal_error_handler($e);
}
<?php
// Как это, блядь, вообще работает?
date_default_timezone_set('Europe/Moscow');
session_start();
$authSalt = getenv('AUTH_SALT');
if ($authSalt === false || $authSalt === '') {
    http_response_code(500);
    exit('AUTH_SALT is required');
}
define('SALT', $authSalt);
unset($authSalt);
const TECH_WORK = false;
const TEST_SITE = false;
$_HTML = '';
$_CONFIG['global']['error_access'] = ['Cosmo', 'luxfero'];
$_CONFIG['global']['allowed_wo_auth'] = ['login', 'register', 'privacy'];
$_CONFIG['global']['error_pages'] = ['403', '404', '500'];
define('ARZ_REQUEST_METHOD', $_SERVER['REQUEST_METHOD']);
require __DIR__ . '/functions.php';
define("ARZ_SITE_NAME", GetSiteName());
define("ARZ_DOMAIN", GetSiteDomain());
define("ARZ_ZONE", GetSiteZone());
define("ARZ_URL", SplitUrl());
$_ACTION = protectRequire(CheckSplitUrl(ARZ_URL, 1));
$_ACTION = explode('?', $_ACTION)[0];
if ($_ACTION == 'render.php') arz_redirect('/profile', true);
$_USER = false;
$_USER_ID = false;
$DB = null;
$_SITE_BD = null;
$_SERVER_SETTINGS = null;
require_once (getenv('ZENO_SITE') ? __DIR__.'/../local/auth-env.php' : __DIR__.'/app/config/env.php');
require_once __DIR__ . '/app/config/auth.config.php';

// Загрузка конфигурации для конкретного сайта
if(file_exists(__DIR__.'/app/config/'.ARZ_SITE_NAME.'.config.php')) {
    require_once __DIR__.'/app/config/'.ARZ_SITE_NAME.'.config.php';
} else if(ARZ_SITE_NAME !== 'auth') {
    arz_post_exit('Произошла непредвиденная ошибка, обязательно сообщите о ней разработчикам!');
}

try {
    $DB = new PDO('mysql:host=127.0.0.1;dbname=arizona_auth;charset=utf8mb4', DB_USER, DB_PASS);
} catch (PDOException $e) {
    arz_post_exit('Ошибка #13 на стороне сайта, сообщите разрабочтикам!');
}

try {
    $_SITE_BD = new PDO('mysql:host=' . $_CONFIG[ARZ_SITE_NAME]['database']['host'] . ';dbname=' . $_CONFIG[ARZ_SITE_NAME]['database']['base'], $_CONFIG[ARZ_SITE_NAME]['database']['user'], $_CONFIG[ARZ_SITE_NAME]['database']['password']);
} catch (PDOException $e) {
     arz_post_exit('Ошибка #2 на стороне сайта! Обратитесь к разработчикам');
}

$__POST = null;
$__GET = null;
$_IS_STAFF = 0;
$_SITE = null;

$_ACCESS = 0;

$payload = (isset($_COOKIE['jwt']) ? jwt_decode($_COOKIE['jwt']) : false);
(isset($_COOKIE['jwt']) && updateLastActivity($DB, $_COOKIE['jwt']));
require_once(__DIR__ . '/app/config/' . ARZ_SITE_NAME . '.config.php');
$_SITE = $_CONFIG[ ARZ_SITE_NAME ];
define("SITE_NAME_RUS", $_SITE['config']['app_name']);
if (!isset($_COOKIE["jwt"])) {
    if (!in_array($_ACTION, $_CONFIG['global']['allowed_wo_auth']) and !in_array($_ACTION, $_CONFIG['global']['error_pages']) and !str_contains($_ACTION, 'api')) {
        arz_redirect('/login', true);
    }
} else {
    if ($payload) {
        $_GID = $payload['gid'];
        if (in_array($_ACTION, $_CONFIG['global']['allowed_wo_auth']) and $_ACTION !== 'privacy') {
            arz_redirect('/profile', true);
        }
        if ($_ACTION == 'logout') {
            arz_session_unset($DB);
            session_destroy();
            arz_redirect('/login', true);
        }
        if (isset($_COOKIE['jwt'])) {
            $stmt = $DB->prepare("SELECT * FROM arizona_auth.sessions WHERE `token` = :token");
            $stmt->execute([ 'token' => $_COOKIE['jwt'] ]);
            $sessionData = $stmt->fetch(PDO::FETCH_LAZY);
            if (!$sessionData) {
                arz_session_unset($DB);
                if (ARZ_REQUEST_METHOD === 'POST') arz_post_exit('Ваша сессия была завершена. Перезайдите в аккаунт!');
                else if (ARZ_REQUEST_METHOD === 'GET') arz_get_exit('Ваша сессия была завершена. Перезайдите в аккаунт', false);
            } else {
                $_USER_SESSION['info'] = jwt_decode($sessionData['token']);
                $_USER_SESSION['browser'] = $sessionData['browser'];
                $_USER_SESSION['ip_address'] = $sessionData['ip_address'];
                $_USER_SESSION['last_activity'] = $sessionData['last_activity'];
                $_USER_SESSION['created'] = $sessionData['created'];
            }
        }
        if (TECH_WORK) {
            if (ARZ_REQUEST_METHOD === 'POST') arz_post_exit('На данный момент на сайте проводятся технические работы, приносим свои извинения за предоставленные неудобства.');
            else if (ARZ_REQUEST_METHOD === 'GET') arz_get_exit('На данный момент на сайте проводятся технические работы, приносим свои извинения за предоставленные неудобства.');
        }
        $stmt = $DB->prepare("SELECT * FROM `users` WHERE `id` = :id");
        $stmt->execute([ ':id' => $_GID ]);
        $_USER_ID = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$_USER_ID) {
            arz_session_unset($DB);
            arz_redirect('/login', true);
        }
        if(ARZ_SITE_NAME != 'auth') {
            if(ARZ_SITE_NAME == '13') {
                $stmt = $_SITE_BD->prepare("SELECT * FROM `admins` WHERE `vk_id` = :id");
                $stmt->execute([ ':id' => $_USER_ID['vk_id'] ]);
                $_USER = $stmt->fetch(PDO::FETCH_ASSOC);
                if(!$_USER) {
                    arz_get_exit("У Вас нет доступа к сайту, для получения доступа к сайту обратитесь к руководству проекта");
                }
                if(!$_USER['is_active']) {
                    arz_get_exit("У Вас отсутствует доступ к сайту, обратитесь к руководству проекта.");
                }
            } else {
                $stmt = $DB->prepare("SELECT * FROM `users` WHERE `auth` = :id");
                $stmt->execute([ ':id' => $_GID ]);
                $_USER = $stmt->fetch(PDO::FETCH_ASSOC);
                if(!$_USER) {
                    arz_get_exit("У Вас нет доступа к сайту, обратитесь в поддержку, если считаете, что это ошибка.");
                }
            }
        } else {
            $_USER = $_USER_ID;
        }
        if (TEST_SITE) {
            if ($_USER_ID) {
                $badges = json_decode($_USER_ID['badges'], true) ?? [];
                $allowed_badges = [ 2, 5, 22 ];
                $has_access = false;
                foreach ($allowed_badges as $badge) {
                    if (in_array($badge, $badges)) {
                        $has_access = true;
                        break;
                    }
                }
                if (ARZ_REQUEST_METHOD === 'POST') arz_post_exit('Похоже, у Вас нет доступа к данному сайту, проверьте ссылку в адресной строке и перейдите на основной сайт.');
                else if (ARZ_REQUEST_METHOD === 'GET') arz_get_exit('Похоже, у Вас нет доступа к данному сайту, проверьте ссылку в адресной строке и перейдите на основной сайт.');
            }
        }
        $_IS_STAFF = $_USER['is_staff'];
        $_USER_ID['updated'] = date("Y-m-d H:i:i");

        if(ARZ_SITE_NAME != 'auth') {
            $_ACCESS = $_USER['access'];
        }

        if ($_USER_ID['ban_until'] != 0) {
            if (ARZ_REQUEST_METHOD === 'POST') arz_post_exit('Ваш аккаунт был заблокирован, если Вы считаете, что это ошибка - обратитесь в Техническую Поддержку.');
            else if (ARZ_REQUEST_METHOD === 'GET') arz_get_exit('Ваш аккаунт был заблокирован, если Вы считаете, что это ошибка - обратитесь в <a href="https://arztools.tech/links/ds">Техническую Поддержку</a>.');
        }
        $_SESSION['last_online_update'] ??= 0;
        if (time() - $_SESSION['last_online_update'] >= 300) {
            $_SESSION['last_online_update'] = time();
            $stmt = $DB->prepare("UPDATE `users` SET `updated` = :time WHERE `id` = :id");
            $stmt->execute([ 
                ':time' => date('Y-m-d H:i:s'),
                ':id' => $_USER_ID['id'],
            ]);
        }
        if (!in_array($_SERVER['REQUEST_URI'], [ '/edit-password', '/api/edit-password', '/connect-form', '/api/connect-form' ])) {
            if (!in_array($_GET['state'] ?? '', [ 'vk-connect', 'discord-connect' ])) {
                if (!isset($_USER_ID['password'], $_USER_ID['login'])) {
                    if (ARZ_REQUEST_METHOD === 'POST') arz_post_exit('На вашем аккаунте не установлен логин/пароль');
                    else if (ARZ_REQUEST_METHOD === 'GET') {
                        arz_redirect('/edit-password', true);
                    }
                } elseif (!isset($_USER_ID['vk_id']) || (!getenv('ZENO_SITE') && !isset($_USER_ID['ds_id']))) {
                    if (ARZ_REQUEST_METHOD === 'POST') arz_post_exit('К вашему аккаунту не привязаны соц. сети');
                    else if (ARZ_REQUEST_METHOD === 'GET') {
                        arz_redirect('/connect-form', true);
                    }
                }
            }
        }
        if ($_SERVER['HTTP_USER_AGENT'] != $_USER_SESSION['browser']) {
            arz_session_unset($DB);
            if (ARZ_REQUEST_METHOD === 'POST') arz_post_exit('На вашем аккаунте замечена подозрительная активность #2. Сессия была завершена принудительно!');
            else if (ARZ_REQUEST_METHOD === 'GET') arz_get_exit('На вашем аккаунте замечена подозрительная активность #2. Сессия была завершена принудительно!', false);
        }
    } else {
        setcookie("jwt", "", time() + (86400 * 7), "/", "." . ARZ_DOMAIN . "." . ARZ_ZONE, false, true);
        if (ARZ_REQUEST_METHOD === 'GET') arz_get_exit('Доступ запрещен', false);
        if (ARZ_REQUEST_METHOD === 'POST') arz_post_exit('Доступ запрещен');
    }
}
if (ARZ_REQUEST_METHOD === 'GET') {
    foreach ($_GET as $key => $value) {
        $_GET[ $key ] = protectXSS($value);
        $__GET[ $key ] = protectXSS($value);
    }
    if (!$_ACTION) arz_redirect('/profile', true);
    if ($_ACTION == 'api') arz_get_exit('Тип запроса недопустим для API');
    $excludePatterns = [
        'edit-', 'activate-', 'app', 'assets', 'vendor', 'add-', 'tables',
        '404', '403', '500', 'image', '.ico', '.png', '.jpg', '.gif', '.txt'
    ];
    if (!array_filter($excludePatterns, fn($pattern) => str_contains($_SERVER['REQUEST_URI'], $pattern))) {
        $_SESSION['last_page'] = 'https://' . $_SERVER['HTTP_HOST'] . $_SERVER['REQUEST_URI'];
    }    
    ob_start();
    if (in_array($_ACTION, $_CONFIG['global']['error_pages'])) {
        include __DIR__ . '/app/pages/' . $_ACTION . '.php';
        $_HTML = ob_get_clean();
    } elseif (!file_exists(__DIR__ . '/app/pages/' . ARZ_SITE_NAME . '/' . $_ACTION . '.php') and !in_array($_ACTION, $_CONFIG['global']['error_pages'])) {
        $_ACTION = '404';
        include __DIR__ . '/app/pages/404.php';
        $_HTML = ob_get_clean();
    } else {
        include __DIR__ . '/app/pages/' . ARZ_SITE_NAME . '/' . $_ACTION . '.php';
        $_HTML = ob_get_clean();
    }
    $_LOAD_PAGES = [ 'connect-form', 'edit-password', 'edit-nickname' ];
    if (isset($payload['gid'])) {
        createLog();
        if ($_ACTION != 'tables') {
            if (!in_array($_ACTION, $_LOAD_PAGES) && !in_array($_ACTION, $_CONFIG['global']['error_pages'])) require(__DIR__ . '/app/generator/template.php');
            else require __DIR__ . '/app/generator/no-auth.php';
        } else {
            echo $_HTML;
        }
    } else {
        if (!in_array($_ACTION, $_CONFIG['global']['allowed_wo_auth']) and !in_array($_ACTION, $_CONFIG['global']['error_pages'])) {
            arz_redirect('/login', true);
        }
        require(__DIR__ . '/app/generator/no-auth.php');
    }
}
else if (ARZ_REQUEST_METHOD === 'POST') {
    if ($_ACTION == 'api') {
        $_METHOD_TMP = protectRequire(CheckSplitUrl(ARZ_URL, 2));
        if (!$_METHOD_TMP) arz_post_exit('Метод не указан');
        if (!isset($_SITE['api']['methods'][$_METHOD_TMP])) arz_post_exit('Метод не существует');

        $_METHOD_TMP_INFO = $_SITE['api']['methods'][$_METHOD_TMP];

        // Очистка и защита POST-параметров
        foreach ($_POST as $key => $value) {
            $isDefined = isset($_METHOD_TMP_INFO['params'][$key]) || isset($_METHOD_TMP_INFO['payload'][$key]);
            if (!$isDefined) {
                unset($_POST[$key]);
            } else {
                $_POST[$key] = protectXSS($value);
                $__POST[$key] = $_POST[$key];
            }
        }

        $_METHOD_TMP_INFO['is_staff'] = $_METHOD_TMP_INFO['is_staff'] ?? false;

        if (isset($payload) && isset($payload['gid'])) {
            createLog();
        }

        if ($_METHOD_TMP_INFO['is_staff'] && !$_IS_STAFF) {
            arz_post_exit('Ваш уровень доступа не позволяет выполнить это действие');
        }

        foreach ($_METHOD_TMP_INFO['params'] as $name => $array) {
            $array['required'] = $array['required'] ?? true;
            $array['is_staff'] = $array['is_staff'] ?? false;

            $paramExists = array_key_exists($name, $_POST);
            $paramValue = $paramExists ? trim((string)$_POST[$name]) : null;

            // Если параметр не передан
            if (!$paramExists || $paramValue === '') {
                if ($array['required']) {
                    if (!$paramExists || $paramValue === '') {
                        if (!$array['is_staff'] || ($array['is_staff'] && $_IS_STAFF)) {
                            arz_post_exit('Вы не передали обязательный параметр "' . $array['ru'] . '"');
                        }
                    }
                } else {
                    unset($_POST[$name]); // Удаляем пустой необязательный параметр
                    continue;
                }
            }

            // Если параметр staff-only, но пользователь не staff
            if ($array['is_staff'] && !$_IS_STAFF) {
                unset($_POST[$name]);
                arz_post_exit('Вы передали параметр "' . $name . '", хотя доступа к нему у вас нет!');
            }

            // Типизация и валидация
            switch ($array['type']) {
                case 'int':
                    if (!is_numeric($_POST[$name])) arz_post_exit('Параметр "' . $array['ru'] . '" должен быть числом');
                    $_POST[$name] = (int)$_POST[$name];
                    break;

                case 'string':
                    $_POST[$name] = (string)$_POST[$name];
                    break;

                case 'color':
                    if (!str_starts_with($_POST[$name], '#')) arz_post_exit('Параметр "' . $array['ru'] . '" должен начинаться с #');
                    break;

                case 'choices':
                    if (isset($array['choices_data'])) {
                        if (!in_array($_POST[$name], $array['choices_data'], true)) {
                            arz_post_exit('Недопустимое значение параметра "' . $array['ru'] . '"');
                        }
                    }
                    break;
            }

            // Проверка длины
            if (!is_array($_POST[$name])) {
                if (isset($array['max_length']) && mb_strlen($_POST[$name]) > $array['max_length']) {
                    arz_post_exit('Слишком большая длина параметра "' . $array['ru'] . '"');
                }
            }

            // Специальная проверка
            if (isset($array['special_check']) && is_callable($array['special_check'])) {
                if (!$array['special_check']($_POST[$name])) {
                    arz_post_exit('Параметр "' . $array['ru'] . '" заполнен неверно');
                }
            }
        }

        include(__DIR__ . '/app/api/' . ARZ_SITE_NAME . '/' . $_METHOD_TMP . '.php');
    }

    else if (!$_ACTION) arz_post_exit('Неизвестное действие');
    else arz_post_exit('POST можно использовать только для запросов к API');
}
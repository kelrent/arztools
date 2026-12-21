<?
    require_once "../config.php";

    function auth() {
        global $cookieFilePath;
        global $header;
        $url = 'https://arizonarp.logsparser.info/login';
        /* ПОЛУЧЕНИЕ ТОКЕНА С ФОРМЫ АВТОРИЗАЦИИ */

        $session = curl_init();
        curl_setopt($session, CURLOPT_URL, $url);
        curl_setopt($session, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($session, CURLOPT_HEADER, true);
        curl_setopt($session, CURLOPT_COOKIEFILE, $cookieFilePath);
        curl_setopt($session, CURLOPT_COOKIEJAR,  $cookieFilePath);
        curl_setopt($session, CURLOPT_FOLLOWLOCATION, true);
        curl_setopt($session, CURLOPT_HTTPHEADER, $header);
        curl_setopt($session, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
        $loginpage = curl_exec($session);

        if (!strpos($loginpage, A_LOGS_USER)) {
            preg_match('/<input type="hidden" name="_token" value="(.+?)">/s', $loginpage, $token);
            /* АВТОРИЗАЦИЯ */

            $loginPOST = ["_token" => $token[1], "name" => A_LOGS_USER, "password" => A_LOGS_PASS];

            $session = curl_init();
            curl_setopt($session, CURLOPT_URL, $url);
            curl_setopt($session, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($session, CURLOPT_HEADER, true);
            curl_setopt($session, CURLOPT_COOKIEFILE, $cookieFilePath);
            curl_setopt($session, CURLOPT_COOKIEJAR,  $cookieFilePath);
            curl_setopt($session, CURLOPT_FOLLOWLOCATION, true);
            curl_setopt($session, CURLOPT_POSTFIELDS, $loginPOST);
            curl_setopt($session, CURLOPT_HTTPHEADER, $header);
            curl_setopt($session, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
            $loginpage = curl_exec($session);

            preg_match('/<input type="hidden" name="_token" value="(.+?)">/s', $loginpage, $token);

            /* ГУГЛ КЛЮЧ */
            $ga = new PHPGangsta_GoogleAuthenticator();
            $code = $ga->getCode(A_LOGS_TOTP); 

            /* ЗАПРОС 2FA */
            $authPOST = ["_token" => $token[1], "code" => $code];

            $url = 'https://arizonarp.logsparser.info/authenticator';
            $session = curl_init();
            curl_setopt($session, CURLOPT_URL, $url);
            curl_setopt($session, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($session, CURLOPT_HEADER, true);
            curl_setopt($session, CURLOPT_COOKIEFILE, $cookieFilePath);
            curl_setopt($session, CURLOPT_COOKIEJAR,  $cookieFilePath);
            curl_setopt($session, CURLOPT_FOLLOWLOCATION, true);
            curl_setopt($session, CURLOPT_POSTFIELDS, $authPOST);
            curl_setopt($session, CURLOPT_HTTPHEADER, $header);
            curl_setopt($session, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
            $loginpage = curl_exec($session);
        }
        return (strpos($loginpage, A_LOGS_USER) ? true : false);
    }

    function authRodina() {
        global $cookieFilePath;
        global $header;
        $url = 'https://rodina.logsparser.info/login';
        /* ПОЛУЧЕНИЕ ТОКЕНА С ФОРМЫ АВТОРИЗАЦИИ */

        $session = curl_init();
        curl_setopt($session, CURLOPT_URL, $url);
        curl_setopt($session, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($session, CURLOPT_HEADER, true);
        curl_setopt($session, CURLOPT_COOKIEFILE, $cookieFilePath);
        curl_setopt($session, CURLOPT_COOKIEJAR,  $cookieFilePath);
        curl_setopt($session, CURLOPT_FOLLOWLOCATION, true);
        curl_setopt($session, CURLOPT_HTTPHEADER, $header);
        curl_setopt($session, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
        $loginpage = curl_exec($session);

        if (!strpos($loginpage, R_LOGS_USER)) {
            preg_match('/<input type="hidden" name="_token" value="(.+?)">/s', $loginpage, $token);
            /* АВТОРИЗАЦИЯ */

            $loginPOST = ["_token" => $token[1], "name" => R_LOGS_USER, "password" => R_LOGS_PASS];

            $session = curl_init();
            curl_setopt($session, CURLOPT_URL, $url);
            curl_setopt($session, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($session, CURLOPT_HEADER, true);
            curl_setopt($session, CURLOPT_COOKIEFILE, $cookieFilePath);
            curl_setopt($session, CURLOPT_COOKIEJAR,  $cookieFilePath);
            curl_setopt($session, CURLOPT_FOLLOWLOCATION, true);
            curl_setopt($session, CURLOPT_POSTFIELDS, $loginPOST);
            curl_setopt($session, CURLOPT_HTTPHEADER, $header);
            curl_setopt($session, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
            $loginpage = curl_exec($session);

            preg_match('/<input type="hidden" name="_token" value="(.+?)">/s', $loginpage, $token);

            /* ГУГЛ КЛЮЧ */
            $ga = new PHPGangsta_GoogleAuthenticator();
            $code = $ga->getCode(R_LOGS_TOTP); 

            /* ЗАПРОС 2FA */
            $authPOST = ["_token" => $token[1], "code" => $code];

            $url = 'https://rodina.logsparser.info/authenticator';
            $session = curl_init();
            curl_setopt($session, CURLOPT_URL, $url);
            curl_setopt($session, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($session, CURLOPT_HEADER, true);
            curl_setopt($session, CURLOPT_COOKIEFILE, $cookieFilePath);
            curl_setopt($session, CURLOPT_COOKIEJAR,  $cookieFilePath);
            curl_setopt($session, CURLOPT_FOLLOWLOCATION, true);
            curl_setopt($session, CURLOPT_POSTFIELDS, $authPOST);
            curl_setopt($session, CURLOPT_HTTPHEADER, $header);
            curl_setopt($session, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
            $loginpage = curl_exec($session);
        }
        return (strpos($loginpage, R_LOGS_USER) ? true : false);
    }
?>
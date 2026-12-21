<?
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
ini_set('max_execution_time', 300);

// error_reporting(E_ALL);

session_start();
require_once("../connection.php");
require_once("assets/functions.php");

$siteUrl = "https://" . $_SERVER["SERVER_NAME"] . "/auth.php";

if (get('action') == 'login') {
    if (get('service') == 'vk') {
        $params = array(
            'client_id' => OAUTH2_CLIENT_ID_VK,
            'redirect_uri' => $siteUrl . "?service=vk",
            'response_type' => 'code'
        );
        header("Location: http://oauth.vk.ru/authorize?" . http_build_query($params));
    }
    if (get('service') == 'discord') {
        $params = array(
            'client_id' => OAUTH2_CLIENT_ID,
            'redirect_uri' => $siteUrl . "?service=discord",
            'response_type' => 'code',
            'scope' => 'identify'
        );
        header('Location: https://discord.com/api/oauth2/authorize?' . http_build_query($params));
    }
    die();
}

if(get('code')) {
    $_SESSION['HTTP_USER_AGENT'] = sha1($_SERVER['HTTP_USER_AGENT']);

    if (get('service') == 'vk') {
        $token = array(
            "client_id" => OAUTH2_CLIENT_ID_VK,
            "client_secret" => OAUTH2_CLIENT_SECRET_VK,
            "code" => get('code'),
            "redirect_uri" =>  $siteUrl."?service=vk"
        );

        $ch = curl_init('https://oauth.vk.ru/access_token?' . http_build_query($token));
        curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, TRUE);
        curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
      
        $response = curl_exec($ch);
        $vk_answer = json_decode($response);

        if (empty($vk_answer->error)) {

            $_SESSION["userVK"] = $vk_answer->user_id;
            $auth = checkRegUser("vk", $_SESSION["userVK"]);

            if ($auth == false) {
                if (!empty($_SESSION["userDiscord"])) {
                    if (checkRemoveOnThisID($_SESSION["userDiscord"],$_SESSION["userVK"])) {
                        header("Location: /denied.php");
                        die();
                    }
                    if (!empty($_SESSION["userID"])) {
                        $query = $DB->prepare("UPDATE `users` SET `vkid` = ? WHERE `id`= ?");
                        $query->execute([$_SESSION["userVK"], $_SESSION["userID"]]);

                        downloadAvatar($_SESSION["userDiscord"]);   
                        header("Location: /profile.php?id={$_SESSION["userID"]}");
                        die();
                    }
                    header("Location: /signup.php");
                    die();
                }
                header("Location: /discord.php");
            } else {
                $_SESSION["userID"] = $auth["id"];
                $_SESSION["sessionIP"] = $_SERVER['REMOTE_ADDR'];

                if (empty($auth["idds"])) {
                    if (!empty($_SESSION["userDiscord"])) {
                        if (checkRemoveOnThisID($_SESSION["userDiscord"],$_SESSION["userVK"])) {
                            header("Location: /denied.php");
                            die();
                        }
                        $query = $DB->prepare("UPDATE `users` SET `idds` = ? WHERE `id`= ?");
                        $query->execute([$_SESSION["userDiscord"], $_SESSION["userID"]]);
                    } else {
                        header("Location: /discord.php");
                        die();
                    }
                }
                downloadAvatar($auth["idds"]);  
                header("Location: /profile.php?id={$auth["id"]}");
            }
        } else {
            header("Location: /vk.php");
        }
    }
    if (get('service') == 'discord') {

        $token = [
            "grant_type" => "authorization_code",
            'client_id' => OAUTH2_CLIENT_ID,
            'client_secret' => OAUTH2_CLIENT_SECRET,
            'redirect_uri' => $siteUrl."?service=discord",
            'code' => get('code')
        ];

        $ch = curl_init('https://discord.com/api/oauth2/token');
        curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, TRUE);
        curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($token));
        $headers[] = 'Accept: application/json';
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);

        $response = curl_exec($ch);

        $ds_answer = json_decode($response);

        if (!empty($ds_answer->access_token)) {
            $ch = curl_init('https://discord.com/api/users/@me');
            curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, TRUE);
            $headers[] = 'Accept: application/json';
            $headers[] = 'Authorization: Bearer ' . $ds_answer->access_token;

            curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
            curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);

            $response = curl_exec($ch);
            $ds_answer_auth = json_decode($response);
            if (!empty($ds_answer_auth->id)) {
                $_SESSION["dsAvatar"] = $ds_answer_auth->avatar;
                $_SESSION["dsBanner"] = $ds_answer_auth->banner;

                $_SESSION["userDiscord"] = $ds_answer_auth->id;
                $auth = checkRegUser("ds", $_SESSION["userDiscord"]);

                if ($auth == false) {
                    if (!empty($_SESSION["userVK"])) {
                        if (checkRemoveOnThisID($_SESSION["userDiscord"],$_SESSION["userVK"])) {
                            header("Location: /denied.php");
                            die();
                        }
                        if (!empty($_SESSION["userID"])) {
                            $query = $DB->prepare("UPDATE `users` SET `idds` = ? WHERE `id`= ?");
                            $query->execute([$_SESSION["userDiscord"], $_SESSION["userID"]]);

                            downloadAvatar($_SESSION["userDiscord"]);   
                            header("Location: /profile.php?id={$_SESSION["userID"]}");
                            die();
                        }
                        header("Location: /signup.php");
                        die();
                    } 
                    header("Location: /vk.php");
                } else {
                    $_SESSION["userID"] = $auth["id"];
                    $_SESSION["sessionIP"] = $_SERVER['REMOTE_ADDR'];

                    if (empty($auth["vkid"])) {
                        if (!empty($_SESSION["userVK"])) {
                            if (checkRemoveOnThisID($_SESSION["userDiscord"],$_SESSION["userVK"])) {
                                header("Location: /denied.php");
                                die();
                            }
                            $query = $DB->prepare("UPDATE `users` SET `vkid` = ? WHERE `id`= ?");
                            $query->execute([$_SESSION["userVK"], $_SESSION["userID"]]);
                        } else {
                            header("Location: /vk.php");
                            die();
                        }
                    }
                    downloadAvatar($auth["idds"]);
                    header("Location: /profile.php?id={$auth["id"]}");
                }
            } else {
                header("Location: /discord.php");
            }
        } else {
            header("Location: /discord.php");
        }
    }
    die();
}

if (get('action') == 'logout') {
    session_destroy();
    header('Location: /');
    die();
}

function get($key, $default = NULL)
{
    return array_key_exists($key, $_GET) ? $_GET[$key] : $default;
}

?>
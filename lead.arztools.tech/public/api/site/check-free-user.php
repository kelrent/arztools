<?
    session_start();
    require_once("../../assets/assets.php");
    require_once("../../assets/functions.php");
    require_once("../../../connection.php");
    $auth = authuser();
    if (!$auth["auth"]) {
        exit;
    }
    $user = $auth["user"];
    header('Content-type: application/json');
    if (empty($_POST["idvk"]) or empty($_POST["idds"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка входных данных!"]));
    }
    if (!checkDostup($user, "ADD_LEADER")) {
        exit;
    }
    $vkid = $_POST["idvk"];
    $idds = $_POST["idds"]; 

    // Оставлен вариант при котором пользователь, вносимый как руководитель, не будет иметь привязанный вк или дискорд

    if (!preg_match("/^\d+$/", $idds) or !preg_match("/^(?:\d+|https:\/\/vk\.ru\/[a-zA-Z0-9_]+)$/", $vkid)) {
        exit(json_encode(["success" => false, "msg" => "Неверный формат Discord ID или ВК"]));
    }

    // Проверка вк
    if (!is_numeric($vkid)) {
        $path = str_replace("https://vk.ru/", "",$vkid);
        
        // Проверяем формат ссылки
        if (strpos($path, 'id') === 0) {
            $vkid = str_replace("id", "", $path);
        } else {
            $accessToken = '4301e57f4301e57f4301e57f8040238b83443014301e57f24238505d180525313147f19'; // ТОКЕН ИСПОЛЬЗУЕТСЯ МОЙ // angel (пиздец ты чел // Cosmo)
        
            $url = 'https://api.vk.ru/method/users.get';
        
            $params = [
                'user_ids' => $path,
                'access_token' => $accessToken,
                'v' => '5.199' // Версия API
            ];
        
            $queryString = http_build_query($params);
            $requestUrl = $url . '?' . $queryString;
        
            $response = file_get_contents($requestUrl);
        
            $data = json_decode($response, true);

            $vkResult = "";

            if (isset($data['error'])) {
                exit(json_encode(["success" => false, "msg" => "Ошибка получения VK ID"]));
            } else {
                $vkid = $data["response"][0]["id"];
            }
        }
    }

    $regVK = checkRegUser("vk", $vkid);
    $regDS = checkRegUser("ds", $idds);

    if ($regDS and $regVK) {
        if ($regVK["id"] == $regDS["id"] and $regDS["idds"] == $regVK["idds"] and $regDS["vkid"] == $regVK["vkid"]) {
            if ($regVK["sphereid"] == NULL) {
                exit(json_encode(["success" => true, "msg" => "<div class='d-flex flex-column'><p>Добавить пользователя <a href='/profile.php?id={$regVK["id"]}'>{$regVK["nick"]}[ID: {$regVK["id"]}]</a> в качестве руководителя?</p><button id='success-user' class='btn btn-success mb-2'>Да</button><button onclick='returnToFormInfo()' class='btn btn-danger'>Нет</button></div><input type='hidden' id='idUser' value='{$regVK["id"]}'>", "vkid" => $vkid, "idds" => $idds]));  
            } else {
                exit(json_encode(["success" => false, "msg" => "Пользователь уже на должности!<br>Пользователь: <a href='/profile.php?id={$regVK["id"]}'>{$regVK["nick"]}[ID: {$regVK["id"]}]</a>"]));
            }
        } else {
            exit(json_encode( ["success" => false, "msg" => "Ошибка добавления. Соцсети привязаны к разным аккаунтам"]));
        }
    } else {
        if (!$regVK and !$regDS) {
            if (!empty($vkid) and !empty($idds)) {
                exit(json_encode( ["success" => true, "msg" => "<div class='d-flex flex-column'><p class='mb-1'>Добавить нового пользователя в качестве руководителя?</p><p class='text-danger'>Перед занесением внимательно проверьте данные!</p><button id='success-user' class='btn btn-success mb-2'>Да</button><button onclick='returnToFormInfo()' class='btn btn-danger'>Нет</button></div><input type='hidden' id='idUser' value=''>", "vkid" => $vkid, "idds" => $idds]));                
            } else {
                exit(json_encode( ["success" => false, "msg" => "Для добавления нового пользователя необходимо указать Дискорд и ВК!"]));
            }
        } else {
            $user = ($regDS ? $regDS : $regVK);
            if ($user["sphereid"] == NULL) {
                exit(json_encode(["success" => true, "msg" => "<div class='d-flex flex-column'><p>Добавить пользователя <a href='/profile.php?id={$user["id"]}'>{$user["nick"]}[ID: {$user["id"]}]</a> в качестве руководителя?</p><button id='success-user' class='btn btn-success mb-2'>Да</button><button onclick='returnToFormInfo()' class='btn btn-danger'>Нет</button></div><input type='hidden' id='idUser' value='{$user["id"]}'>", "vkid" => $vkid, "idds" => $idds]));  
            } else {
                exit(json_encode(["success" => false, "msg" => "Пользователь уже на должности!<br>Пользователь: <a href='/profile.php?id={$user["id"]}'>{$user["nick"]}[ID: {$user["id"]}]</a>"]));
            }
        }
    }
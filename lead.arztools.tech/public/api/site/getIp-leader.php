<?
    session_start();
    require_once("../../assets/functions.php");
    require_once("../../../connection.php");
    $auth = authuser();

    if (!$auth["auth"]) {
        exit;
    }

    $user = $auth["user"];

    header('Content-type: application/json');

    if (!checkDostup($user, "CHANGE_LEADER")) {
        exit(json_encode(["success" => false, "msg" => "Недостаточно прав для выполнения этого действия"]));
    }
    if (empty($_SESSION["server"])) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка получения сервера"]));
    }
    if (empty($_POST["id"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка запроса"]));
    }

    $server = $_SESSION["server"];
    $id = $_POST["id"];

    $query = $DB->prepare("SELECT * FROM `leaders` LEFT JOIN users ON iduser = id LEFT JOIN fractions ON vidfrac = idfrac WHERE `idlead` = ?");
    $query->execute([$id]);
    $leader = $query->fetch();
    if (empty($leader)) {
        exit(json_encode(["success" => false, "msg" => "Ошибка получения руководителя"]));
    }
    if (!checkDostupFraction($user["spheres"], $leader["vidfrac"], $user["admin"])) {
        exit(json_encode(["success" => false, "msg" => "Нет доступа!"]));
    }
    if ($server != $leader["serverLeader"] and !$user["admin"]) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка доступа к серверу"]));
    }

    if (empty($leader["lastIp"]) or empty($leader["regIp"])) {
        exit(json_encode(value: ["success" => false, "msg" => "IP адреса не найдены, попробуйте позже"]));
    }

    function getIpInfo($ip) {
        $url = "http://ip-api.com/json/{$ip}?fields=status,message,country,city,lat,lon,as,mobile,proxy,hosting&lang=ru";
    
        $response = file_get_contents($url);
        $ipData = json_decode($response, true);
    
        return $ipData;
    }
    
    function calculateDistance($lat1, $lon1, $lat2, $lon2) {
        $earthRadius = 6371; // Радиус Земли в километрах
    
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);
    
        $a = sin($dLat / 2) * sin($dLat / 2) +
            cos(deg2rad($lat1)) * cos(deg2rad($lat2)) *
            sin($dLon / 2) * sin($dLon / 2);
        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));
    
        return $earthRadius * $c; // Расстояние в километрах
    }

    $info1 = getIpInfo($leader["lastIp"]);
    $info2 = getIpInfo($leader["regIp"]);
    
    $data = ["L-IP" => ["ip" => $leader["lastIp"], "location" => "undefined", "as" => "undefined", "mobile" => false, "proxy" => false, "hosting" => false], "R-IP" => ["ip" => $leader["regIp"], "location" => "undefined", "as" => "undefined", "mobile" => false, "proxy" => false, "hosting" => false], "diff" => "undefined"];

    if (!empty($info1)) {
        if ($info1["status"] == "success") {
            $data["L-IP"] = ["ip" => $leader["lastIp"], "location" => $info1["city"]."/".$info1["country"], "as" => $info1["as"], "mobile" => $info1["mobile"], "proxy" => $info1["proxy"], "hosting" => $info1["hosting"]];
        }
    }

    if (!empty($info2)) {
        if ($info2["status"] == "success") {
            $data["R-IP"] = ["ip" => $leader["regIp"], "location" => $info2["city"]."/".$info2["country"], "as" => $info2["as"], "mobile" => $info2["mobile"], "proxy" => $info2["proxy"], "hosting" => $info2["hosting"]];
        }
    }

    if (!empty($info1) and !empty($info2)) {
        if ($info1["status"] == "success" and $info2["status"] == "success") {
            $data["diff"] = calculateDistance($info1["lat"],$info1["lon"],$info2["lat"],$info2["lon"]);
        }
    }

    $html = "<div class='row'>
        <div class='col-md-6 mb-2'>
            <div class='card py-0' style='height: 100%;'>
                <div class='card-header'>
                    <h5 class='mb-0'>REG IP</h5>
                </div>
                <div class='card-body'>
                    <p class='mb-2'><b>IP:</b> {$data["R-IP"]["ip"]}</p>
                    <p class='mb-2'><b>Локация:</b> {$data["R-IP"]["location"]}</p>
                    <p class='mb-2'><b>Провайдер:</b> {$data["R-IP"]["as"]}</p>
                    <p class='mb-2'><b>Мобильный:</b> ".($data["R-IP"]["mobile"] ? "Да" : "Нет")."</p>
                    <p class='mb-2'><b>Прокси:</b> ".($data["R-IP"]["proxy"] ? "Да" : "Нет")."</p>
                    <p class='mb-2'><b>Хостинг:</b> ".($data["R-IP"]["hosting"] ? "Да" : "Нет")."</p>
                </div>
            </div>
        </div>
        <div class='col-md-6 mb-2'>
            <div class='card py-0' style='height: 100%;'>
                <div class='card-header'>
                    <h5 class='mb-0'>LAST IP</h5>
                </div>
                <div class='card-body pb-0'>
                    <p class='mb-2'><b>IP:</b> {$data["L-IP"]["ip"]}</p>
                    <p class='mb-2'><b>Локация:</b> {$data["L-IP"]["location"]}</p>
                    <p class='mb-2'><b>Провайдер:</b> {$data["L-IP"]["as"]}</p>
                    <p class='mb-2'><b>Мобильный:</b> ".($data["L-IP"]["mobile"] ? "Да" : "Нет")."</p>
                    <p class='mb-2'><b>Прокси:</b> ".($data["L-IP"]["proxy"] ? "Да" : "Нет")."</p>
                    <p class='mb-2'><b>Хостинг:</b> ".($data["L-IP"]["hosting"] ? "Да" : "Нет")."</p>
                </div>
            </div>
        </div>
    </div>
    <div class='mt-2 text-center'>
        <h4>Расстояние между IP:</h4>
        <p class='mb-0'>".round($data["diff"],3)." км</p>
    </div>";

    // Лог будет не виден руководителю
    addlogleader($leader["idlead"], $user["id"], "GET_IP", $server,NULL,NULL,NULL,NULL,0);

    echo json_encode(["success" => true, "msg" => "Запрос IP выполнен!", "data" => $html]);
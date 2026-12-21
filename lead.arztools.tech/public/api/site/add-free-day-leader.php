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

    if (!checkDostup($user, "SHOW_LEADER")) {
        exit(json_encode(["success" => false, "msg" => "Недостаточно прав для выполнения этого действия"]));
    }
    if (empty($_SESSION["server"])) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка получения сервера"]));
    }
    if (empty($_POST["id"]) or empty($_POST["reason"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка запроса"]));
    }

    $server = $_SESSION["server"];
    $id = $_POST["id"];
    $reason = $_POST["reason"];

    // ПРЕДУСМОТРЕНО ВЫСТАВЛЕНИЯ ОСВОБОЖДЕНИЯ ТОЛЬКО ЗА ТЕКУЩИЙ ДЕНЬ
    $date = date("Y-m-d");

    $query = $DB->prepare("SELECT * FROM `leaders` LEFT JOIN users ON iduser = id LEFT JOIN fractions ON vidfrac = idfrac WHERE `idlead` = ?");
    $query->execute([$id]);
    $leader = $query->fetch();
    if (empty($leader)) {
        exit(json_encode(["success" => false, "msg" => "Ошибка получения руководителя"]));
    }
    if (!$leader["active"]) {
        exit(json_encode(["success" => false, "msg" => "Руководитель уже снят!"]));
    }
    if (!checkDostupFraction($user["spheres"], $leader["vidfrac"], $user["admin"])) {
        exit(json_encode(["success" => false, "msg" => "Нет доступа!"]));
    }
    if ($server != $leader["serverLeader"] and !$user["admin"]) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка доступа к серверу"]));
    }
    
    $idlead = $leader["idlead"];
    $queryInactive = $DB->prepare("SELECT * FROM inactives 
    WHERE `status` <= '1' 
    AND `idlead` = ? 
    AND ? BETWEEN `firstinactive` AND `lastinactive`");
    $queryInactive->execute([$idlead, $date]);
    $inactive = $queryInactive->fetch();

    if (!empty($inactive)) {
        exit(json_encode(value: ["success" => false, "msg" => "У руководителя уже есть заявка или неактив на эти даты"]));
    }

    $queryFreeDay = $DB->prepare("SELECT * FROM `leaderlogs` WHERE `typeLog` = 'ADD_FREE_DAY' AND `idLeader` = ? AND `valueChange` = ?");
    $queryFreeDay->execute([$idlead, $date]);
    $freeDay = $queryFreeDay->fetch();
    
    if (!empty($freeDay)) {
        exit(json_encode(value: ["success" => false, "msg" => "У руководителя уже есть освобождение на сегодня"]));
    }

    addlogleader($idlead,$user["id"], "ADD_FREE_DAY", $server,$date, null, null, $reason);

    echo json_encode(["success" => true, "msg" => "Освобождение успешно выдано!"]);
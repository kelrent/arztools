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

    if (!checkDostup($user, "REMOVE_LEADER")) {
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
    WHERE `status` = '1' 
    AND `idlead` = ? 
    ORDER BY `lastinactive` DESC LIMIT 1");
    $queryInactive->execute([$idlead]);
    $inactive = $queryInactive->fetch();

    if (empty($inactive)) {
        exit(json_encode(value: ["success" => false, "msg" => "Не найден неактив"]));
    }
    try {
        $DB->beginTransaction();

        $queryUpd = $DB->prepare("UPDATE `inactives` SET `lastinactive` = ? WHERE `idinact` = ?");
        $queryUpd->execute([date("Y-m-d"), $inactive["idinact"]]);

        addlogleader($idlead,$user["id"], "REMOVE_INACTIVE", $server,NULL, NULL, NULL, $reason);
        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка изменения руководителя! Обратитесь к администрации сайта"]));
    }

    echo json_encode(["success" => true, "msg" => "Неактив успешно выдан!"]);
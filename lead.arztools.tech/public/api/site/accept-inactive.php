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
    if (empty($_POST["state"]) or empty($_POST["idinact"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка запроса"]));
    }

    $server = $_SESSION["server"];
    $idinact = $_POST["idinact"];
    $state = $_POST["state"];

    if ($server != $user["primeServer"] and !$user["admin"]) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка доступа к серверу"]));
    }
    if ($state < 1 and $state > 2) {
        exit(json_encode(["success" => false, "msg" => "Ошибка валидации данных"]));
    }

    $queryInactive = $DB->prepare("SELECT * FROM `inactives` LEFT JOIN leaders ON leaders.idlead = inactives.idlead LEFT JOIN fractions ON idfrac = vidfrac WHERE `idinact` = ?");
    $queryInactive->execute([$idinact]);
    $inact = $queryInactive->fetch();

    if (empty($inact)) {
        exit(json_encode(["success" => false, "msg" => "Неактив не найден!"]));
    }

    if ($inact["status"] !== 0) {
        exit(json_encode(value: ["success" => false, "msg" => "Невозможно изменить данный неактив"]));
    }
    if ($inact["serverLeader"] != $server) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка валидации данных, обратитесь к разработчикам"]));
    }
    if (!checkDostupFraction($user["spheres"], $inact["vidfrac"], $user["admin"])) {
        exit(json_encode(["success" => false, "msg" => "Нет доступа!"]));
    }
    try {
        $DB->beginTransaction();
        $accept = date("Y-m-d H:i:s");
        $usercheck = getScrRoleUser($user)." ".$user["nick"];
        $queryUpd = $DB->prepare("UPDATE `inactives` SET `status` = ?, `usercheck` = ?, `accepttime` = ? WHERE `idinact` = ?");
        $queryUpd->execute([$state, $usercheck, $accept, $inact["idinact"]]);
    
        addlogleader($inact["idlead"],$user["id"], "ACCEPT_INACTIVE", $server,($state == 1 ? "одобрен" : "отказан"), date("d.m.y", strtotime($inact["firstinactive"])), date("d.m.y", strtotime($inact["lastinactive"])), $inact["reason"]);
        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка одобрения неактива! Обратитесь к администрации сайта"]));
    }

    echo json_encode(["success" => true, "msg" => "Статус неактива изменен!"]);
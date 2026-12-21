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
    if (empty($_POST["id"]) or empty($_POST["fdate"]) or empty($_POST["ldate"]) or empty($_POST["reason"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка запроса"]));
    }

    $server = $_SESSION["server"];
    $id = $_POST["id"];
    $fdate = $_POST["fdate"];
    $ldate = $_POST["ldate"];
    $reason = substr(htmlspecialchars(trim($_POST["reason"])), 0, 75);
    $url = !empty($_POST["url"]) ? $_POST["url"] : "";

    if (!($ldate >= date("Y-m-d") and $ldate >= $fdate)) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка заполнения дат!"]));
    }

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
    AND ( (`firstinactive` BETWEEN ? AND ?) OR (`lastinactive` BETWEEN ? AND ?) OR ( ? BETWEEN `firstinactive` AND `lastinactive`) )");
    $queryInactive->execute([$idlead, $fdate, $ldate, $fdate, $ldate, $fdate]);
    $inactive = $queryInactive->fetch();

    if (!empty($inactive)) {
        exit(json_encode(value: ["success" => false, "msg" => "У руководителя уже есть заявка или неактив на эти даты"]));
    }
    try {
        $DB->beginTransaction();
        $userCheck = getScrRoleUser($user)." ".$user["nick"];
        $queryUpd = $DB->prepare("INSERT INTO `inactives`(`idlead`, `firstinactive`, `lastinactive`, `lastInactiveBase`, `reason`, `urlforum`, `status`, `usercheck`, `accepttime`) VALUES (?,?,?,?,?,?,?,?,?)");
        $queryUpd->execute([$idlead,$fdate,$ldate,$ldate,$reason,$url, 1, $userCheck, date("Y-m-d H:i:s")]);

        addlogleader($idlead,$user["id"], "ADD_INACTIVE", $server,NULL, date("d.m.y", strtotime($fdate)), date("d.m.y", strtotime($ldate)), $reason);
        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка добавления неактива! Обратитесь к администрации сайта"]));
    }

    echo json_encode(["success" => true, "msg" => "Неактив успешно выдан!"]);
<?
    session_start();
    require_once("../../assets/functions.php");
    require_once("../../../connection.php");

    $auth = authuser();
    if (!$auth["auth"]) {
        exit;
    }
    header('Content-type: application/json');

    $user = $auth["user"];
    if (!checkDostup($user, "ITS_LEADER")) {
        exit(json_encode(value: ["success" => false, "msg" => "Недостаточно прав для выполнения этого действия"]));
    }
    if (empty($_SESSION["server"])) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка получения сервера"]));
    }

    $server = $_SESSION["server"];
    $iduser = $user["id"];
    $queryLeader = $DB->prepare("SELECT * FROM leaders LEFT JOIN fractions ON vidfrac = idfrac WHERE `iduser` = ? and `active` = '1'");
    $queryLeader->execute([$iduser]);
    $leader = $queryLeader->fetch();
    if (empty($leader)) {
        exit(json_encode(value: ["success" => false, "msg" => "Вы не находитесь на руководящей должности"]));
    }
    if (empty($_POST["firstdate"]) or empty($_POST["lastdate"]) or empty($_POST["reason"])) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка запроса"]));
    }
    $firstdate = $_POST["firstdate"];
    $lastdate = $_POST["lastdate"];
    $reason = substr(htmlspecialchars(trim($_POST["reason"])), 0, 75);
    $url = !empty($_POST["inactiveurl"]) ? $_POST["inactiveurl"] : "";

    $nowdate = date("Y-m-d");
    if (!($lastdate >= $nowdate and $lastdate >= $firstdate)) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка заполнения дат!"]));
    }

    $idlead = $leader["idlead"];
    $queryInactive = $DB->prepare("SELECT * FROM inactives 
    WHERE `status` <= '1' 
    AND `idlead` = ? 
    AND ( (`firstinactive` BETWEEN ? AND ?) OR (`lastinactive` BETWEEN ? AND ?) OR ( ? BETWEEN `firstinactive` AND `lastinactive`) )");
    $queryInactive->execute([$idlead, $firstdate, $lastdate, $firstdate, $lastdate, $firstdate]);
    $inactive = $queryInactive->fetch();

    if (!empty($inactive)) {
        exit(json_encode(value: ["success" => false, "msg" => "У вас уже есть заявка или неактив на эти даты"]));
    }

    try {
        $DB->beginTransaction();
        $queryUpd = $DB->prepare("INSERT INTO `inactives`(`idlead`, `firstinactive`, `lastinactive`, `lastInactiveBase`, `reason`, `urlforum`) VALUES (?, ?, ?, ?, ?, ?)");
        $queryUpd->execute([$idlead,$firstdate,$lastdate,$lastdate,$reason,$url]);

        addlogleader($idlead,$user["id"], "SEND_INACTIVE", $server,NULL, date("d.m.y", strtotime($firstdate)), date("d.m.y", strtotime($lastdate)), $reason);
        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка запроса неактива! Обратитесь к администрации сайта"]));
    }

    echo json_encode(["success" => true, "msg" => "Заявка на неактив успешно создана!"]);
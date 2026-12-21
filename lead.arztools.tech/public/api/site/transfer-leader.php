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

    if (!checkDostup($user, "UP_LEADER")) {
        exit(json_encode(["success" => false, "msg" => "Недостаточно прав для выполнения этого действия"]));
    }
    if (empty($_SESSION["server"])) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка получения сервера"]));
    }
    if (empty($_POST["id"]) or empty($_POST["rank"]) or empty($_POST["fraction"]) or empty($_POST["dateSrok"]) or empty($_POST["reason"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка запроса"]));
    }

    $server = $_SESSION["server"];
    $id = $_POST["id"];
    $date = $_POST["dateSrok"];
    $rank = $_POST["rank"];
    $fraction = $_POST["fraction"];
    $reason = substr(htmlspecialchars(trim($_POST["reason"])), 0, 75);

    if ($date > date("Y-m-d")) {
        exit(json_encode(["success" => false, "msg" => "Дата повышения не может быть больше текущей!"]));
    }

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
    if (!$leader["active"]) {
        exit(json_encode(["success" => false, "msg" => "Руководитель снят!"]));
    }
    if ($leader["rank"] == $rank and $leader["vidfrac"] == $fraction) {
        exit(json_encode(["success" => false, "msg" => "Не выбрана должность для обновления!"]));
    }
    if (!(($rank == 11 and $fraction >= 100 and $fraction <= 103) or ($rank < 11 and ($fraction < 100 or ($fraction >= 601 && $fraction <= 617))) or ($rank == 12 and $fraction == 201))) {
        exit(json_encode(["success" => false, "msg" => "Неверный ранг или организация!"]));
    }
    if ($rank >= 10 and $rank <= 11) {
        $query = $DB->prepare("SELECT * FROM leaders WHERE `rank` = ? and `serverLeader` = ? and `vidfrac` = ? and `active` = '1'");
        $query->execute([$rank, $server, $fraction]);
        $checkLeader = $query->fetch();
        if (!empty($checkLeader)) {
            exit(json_encode(["success" => false, "msg" => "У данной организации уже есть лидер! <a href='/checklead.php?id={$checkLeader["idlead"]}'>Профиль</a>"]));
        }
    }

    $queryFrac = $DB->prepare("SELECT * FROM fractions WHERE `idfrac` = ?");
    $queryFrac->execute([$fraction]);
    $frac = $queryFrac->fetch();

    if (empty($frac)) {
        exit(json_encode(["success" => false, "msg" => "Ошибка получения фракции!"]));
    }
    if (!checkDostupFraction($user["spheres"], $frac["idfrac"], $user["admin"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка доступа к фракции!"]));
    }
    
    $sphereidl = getSphereOnFraction($fraction, $server)["idsphere"];
    
    if (!$sphereidl) {
        exit(json_encode(["success" => false, "msg" => "Ошибка получения фракции!"]));
    }

    $sphereidl = $sphereidl["idsphere"];

    $serverInfo = getInfoAboutServer($server);

    try {
        $DB->beginTransaction();

        if ($rank == 9) {
            $standartBalls = ($frac["isGos"] ? $serverInfo["ZAM_GOS_STANDART_BALLS"] : $serverInfo["ZAM_NEL_STANDART_BALLS"]);
        } else {
            $standartBalls = ($frac["isGos"] ? $serverInfo["LEAD_GOS_STANDART_BALLS"] : $serverInfo["LEAD_NEL_STANDART_BALLS"]);
        }

        $query = $DB->prepare("INSERT INTO `leaders`(`iduser`, `nickleader`, `idAccount`, `serverLeader`, `rank`, `vidfrac`, `postdate`, `postreason`, `balls`) 
        VALUES (?,?,?,?,?,?,?,?,?)");
        $query->execute([$leader["iduser"],$leader["nickleader"], $leader["idAccount"], $leader["serverLeader"], $rank, $frac["idfrac"], $date, $reason, $standartBalls]);

        $leaderID = $DB->lastInsertId();

        $queryUpd = $DB->prepare("UPDATE `leaders` SET `lastreason` = ?, `lastdate` = ?, `active` = '0' WHERE `idlead` = ?");
        $queryUpd->execute([$reason, $date, $id]);

        $query = $DB->prepare("UPDATE `users` SET `sphereid` = ?, `dateChangeRole` = ? WHERE `id`= ?");
        $query->execute([$sphereidl, date("Y-m-d H:i:s"), $leader["iduser"]]);

        $rankNew = ($rank <= 10 ? $rank : "");
        $rankOld = ($leader["rank"] <= 10 ? $leader["rank"] : "");
        // new
        addlogleader($leaderID,$user["id"], "UP_LEADER_ADD",  $server,NULL, trim("{$rankOld} {$leader["fullname"]}"), trim("{$rank} {$frac["fullname"]}"), $reason);
        // old
        addlogleader($id,$user["id"], "UP_LEADER_REMOVE",  $server,NULL, trim("{$rankOld} {$leader["fullname"]}"), trim("{$rank} {$frac["fullname"]}"), $reason);
        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка перевода руководителя! Обратитесь к администрации сайта"]));
    }

    echo json_encode(["success" => true, "msg" => "Руководитель успешно переведен!", "newID" => $leaderID]);
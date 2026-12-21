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
    if (!$leader["active"]) {
        exit(json_encode(["success" => false, "msg" => "Руководитель уже снят!"]));
    }
    if ($leader["rank"] < 10) {
        exit(json_encode(["success" => false, "msg" => "Следующий срок доступен только для лидеров и выше!"]));
    }
    if (!checkDostupFraction($user["spheres"], $leader["vidfrac"], $user["admin"])) {
        exit(json_encode(["success" => false, "msg" => "Нет доступа!"]));
    }
    if ($server != $leader["serverLeader"] and !$user["admin"]) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка доступа к серверу"]));
    }
    if ($leader["dayssrok"] - daysDifference($leader["postdate"], date("Y-m-d")) > 5) {
        exit(json_encode(value: ["success" => false, "msg" => "Следующий срок доступен только если дней срока осталось меньше 5"]));
    }
    
    $serverInfo = getInfoAboutServer($server);
    try {
        $DB->beginTransaction();

        if ($leader["rank"] == 9) {
            $standartBalls = ($leader["isGos"] ? $serverInfo["ZAM_GOS_STANDART_BALLS"] : $serverInfo["ZAM_NEL_STANDART_BALLS"]);
        } else {
            $standartBalls = ($leader["isGos"] ? $serverInfo["LEAD_GOS_STANDART_BALLS"] : $serverInfo["LEAD_NEL_STANDART_BALLS"]);
        }

        $queryUpd = $DB->prepare("UPDATE `leaders` SET `balls` = ?, `preds` = 0, `dayssrok` = `dayssrok`+30, `vigs` = 0 WHERE `idlead` = ?");
        $queryUpd->execute([$standartBalls, $id]);

        if ($leader["vigs"] > 0) {
            addlogleader($id, $user["id"], "CHANGE_VIGS", $server,-$leader["vigs"], $leader["vigs"], 0, "Следующий срок");
        }
        if ($leader["balls"] != $standartBalls) {
            addlogleader($id, $user["id"], "CHANGE_BALLS", $server,(-$leader["balls"] + $standartBalls > 0 ? "+" : "-").abs(-$leader["balls"] + $standartBalls), $leader["balls"], $standartBalls, "Следующий срок");
        }
        if ($leader["preds"] > 0) {
            addlogleader($id, $user["id"], "CHANGE_PREDS", $server,-$leader["preds"], $leader["preds"], 0, "Следующий срок");
        }
        addlogleader($id, $user["id"], "CHANGE_DAYS", $server,"+30", $leader["dayssrok"], $leader["dayssrok"] + 30, "Следующий срок");
        addlogleader($id, $user["id"], "NEXT_LEADER", $server);
        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка изменения руководителя! Обратитесь к администрации сайта"]));
    }
    echo json_encode(["success" => true, "msg" => "Следующий срок успешно выдан!"]);
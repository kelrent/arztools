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
    if (empty($_POST["id"]) or empty($_POST["nick"]) or empty($_POST["idAcc"]) or empty($_POST["reason"]) or empty($_POST["datePost"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка запроса"]));
    }

    $server = $_SESSION["server"];
    $id = $_POST["id"];
    $nick = $_POST["nick"];
    $idAcc = (int)$_POST["idAcc"];
    $reason = $_POST["reason"];
    $datePost = $_POST["datePost"];

    if ($datePost > date("Y-m-d")) {
        exit(json_encode(["success" => false, "msg" => "Дата постановления не может быть больше текущей!"]));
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
    if ($leader["nickleader"] == $nick and $leader["idAccount"] == $idAcc and $leader["postreason"] == $reason and $leader["postdate"] == $datePost) {
        exit(json_encode(value: ["success" => false, "msg" => "Не выбраны данные для обновления!"]));
    }

    try {
        $DB->beginTransaction();
        if ($leader["nickleader"] !== $nick) {
            addlogleader($id,$user["id"], "UPDATE_LEADER_NICK",  $server,NULL, $leader["nickleader"], $nick);
        }
        if ($leader["idAccount"] !== $idAcc) {
            addlogleader($id,$user["id"], "UPDATE_LEADER_IDACCOUNT",  $server,NULL, $leader["idAccount"], $idAcc);
        }
        if ($leader["postreason"] !== $reason) {
            addlogleader($id,$user["id"], "UPDATE_LEADER_POSTREASON",  $server,NULL, $leader["postreason"], $reason);
        }
        if ($leader["postdate"] !== $datePost) {
            addlogleader($id,$user["id"], "UPDATE_LEADER_POSTDATE",  $server,NULL, $leader["postdate"], $datePost);
        }
    
        $queryUpd = $DB->prepare("UPDATE `leaders` SET `nickleader` = ?, `idAccount` = ?, `postreason` = ?, `postdate` = ? WHERE `idlead` = ?");
        $queryUpd->execute([$nick, $idAcc, $reason, $datePost, $id]);
        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка изменения руководителя! Обратитесь к администрации сайта"]));
    }

    echo json_encode(["success" => true, "msg" => "Руководитель успешно изменен!"]);
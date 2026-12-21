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
    if (empty($_POST["id"]) or empty($_POST["reason"]) or empty($_POST["dateEndSrok"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка запроса"]));
    }

    $server = $_SESSION["server"];
    $id = $_POST["id"];
    $dateLast = $_POST["dateEndSrok"];
    $reason = $_POST["reason"];

    if ($dateLast > date("Y-m-d")) {
        exit(json_encode(["success" => false, "msg" => "Дата снятия не может быть больше текущей!"]));
    }

    if (strlen($reason) > 200) {
        exit(json_encode(["success" => false, "msg" => "Слишком длинная причина"]));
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
        exit(json_encode(["success" => false, "msg" => "Руководитель уже снят!"]));
    }
    try {
        $DB->beginTransaction();

        $queryUpd = $DB->prepare("UPDATE `leaders` SET `lastreason` = ?, `lastdate` = ?, `active` = '0' WHERE `idlead` = ?");
        $queryUpd->execute([$reason, $dateLast, $id]);
    
        $query = $DB->prepare("UPDATE `users` SET `sphereid` = NULL, `roleid` = '1', `primeServer` = NULL WHERE `id`= ?");
        $query->execute([$leader["iduser"]]);
    
        addlogleader($id,$user["id"], "REMOVE_LEADER",  $server,NULL, NULL, NULL, $reason);

        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка снятия руководителя! Обратитесь к администрации сайта"]));
    }

    echo json_encode(["success" => true, "msg" => "Руководитель успешно снят!"]);
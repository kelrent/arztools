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
    if (!checkDostup($user, "CHANGE_MY_NICK")) {
        exit(json_encode(["success" => false, "msg" => "Недостаточно прав!"]));
    }
    if (empty($_POST["newnickuser"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка запроса!"]));
    }

    $nowdate = date("Y-m-d H:i:s");
    $newNick = trim($_POST["newnickuser"]);

    if ($newNick == $user["nick"]) {
        exit(json_encode(["success" => false, "msg" => "Ники совпадают!"]));
    }

    if (!preg_match("#^([A-Z][a-zA-z]+_[A-Z][a-zA-Z]+)$#iuS", $newNick)) {
        exit(json_encode(["success" => false, "msg" => "Ник не соответствует формату!"]));
    }
    if (daysDifference($user["lastchangenick"], $nowdate) < 3) {
        exit(json_encode(["success" => false, "msg" => "Прошло меньше 3 дней с последнего изменения!"]));
    }

    $server = (!empty($user["primeServer"]) ? $user["primeServer"] : 0);

    $iduser = $user["id"];

    try {
        $DB->beginTransaction();
        $query = $DB->prepare("UPDATE `users` SET `nick` = ?, `lastchangenick` = ? WHERE `id`= ?");
        $query->execute([$newNick, $nowdate, $iduser]);

        addloguser($iduser, $user["id"], "CHANGE_MY_NICK", $server, $user["nick"], $newNick);

        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка изменения ника! Обратитесь к администрации сайта"]));
    }
    echo json_encode(["success" => true, "msg" => "Ник успешно изменен!"]);
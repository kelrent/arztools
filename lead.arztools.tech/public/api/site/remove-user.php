<?
    session_start();
    require_once("../../assets/assets.php");
    require_once("../../assets/functions.php");
    require_once("../../../connection.php");
    $auth = authuser();
    if (!$auth["auth"]) {
        exit;
    }
    $user = $auth["user"];
    if (empty($_POST["userid"]) or empty($_POST["operation"])) {
        exit;
    }
    header('Content-type: application/json');

    if ($_POST["operation"] == "ban") {
        if (!checkDostup($user, "REMOVE_USER")) {
            exit;
        } 
        $profileid = $_POST["userid"];
        $userload = userforid($profileid);

        if (empty($userload)) {
            exit(json_encode(["success" => false, "msg" => "Пользователь не найден!"]));
        }
        if (empty($_POST["reason"])) {
            exit(json_encode(["success" => false, "msg" => "Не заполнена причина!"]));
        }
        $reason = $_POST["reason"];
        if ($user["id"] == $userload["id"]) {
            exit(json_encode(["success" => false, "msg" => "Нельзя отключить самого себя!"]));
        }
        if ($userload["remove"]) {
            exit(json_encode(["success" => false, "msg" => "Пользователь уже отключен!"]));
        }
        $iduser = $userload["id"];

        $server = (!empty($userload["primeServer"]) ? $userload["primeServer"] : 0);

        try {
            $DB->beginTransaction();
            $query = $DB->prepare("UPDATE `users` SET `sphereid` = NULL, `roleid` = '1', `remove` = '1' WHERE `id`= ?");
            $query->execute([$iduser]);

            $leader = getActualLeader($iduser);
            if (!empty($leader)) {
                $queryUpd = $DB->prepare("UPDATE `leaders` SET `lastreason` = ?, `lastdate` = ?, `active` = '0' WHERE `idlead` = ?");
                $queryUpd->execute(["Отключение аккаунта пользователя", date("Y-m-d"), $leader["idlead"]]);
            
                addlogleader($leader["idlead"],$user["id"], "REMOVE_LEADER",  $server,NULL, NULL, NULL, "Отключение аккаунта пользователя");
            }

            addloguser($iduser, $user["id"], "REMOVE_USER", $server, "1", "0", $reason);
            $DB->commit();
        } catch (Exception $e) {
            $DB->rollBack();
            exit(json_encode(["success" => false, "msg" => "Ошибка изменения пользователя! Обратитесь к администрации сайта"]));
        } 
    } elseif ($_POST["operation"] == "unban") {
        if (!$user["admin"]) { 
            exit(json_encode(["success" => false, "msg" => "Нет доступа!"]));
        }
        $profileid = $_POST["userid"];
        $userload = userforid($profileid);

        if (empty($userload)) {
            exit(json_encode(["success" => false, "msg" => "Пользователь не найден!"]));
        }
        if (!$userload["remove"]) {
            exit(json_encode(["success" => false, "msg" => "Пользователь не отключен!"]));
        }
        if (!checkFreeDS($userload["idds"]) or !checkFreeVK($userload["vkid"])) {
            exit(json_encode(["success" => false, "msg" => "Какая то из соц.сетей занята!"]));
        }
        $iduser = $userload["id"];

        try {
            $DB->beginTransaction();
            $query = $DB->prepare("UPDATE `users` SET `sphereid` = NULL, `roleid` = '1', `remove` = '0', `dateChangeRole` = ? WHERE `id`= ?");
            $query->execute([date("Y-m-d H:i:s"), $iduser]);
    
            addloguser($iduser, $user["id"], "UNREMOVE_USER", 0,"0", "1");
            $DB->commit();
        } catch (Exception $e) {
            $DB->rollBack();
            exit(json_encode(["success" => false, "msg" => "Ошибка изменения пользователя! Обратитесь к администрации сайта"]));
        }
    } else {
        exit(json_encode(["success" => false, "msg" => "Ошибка операции!"]));
    }
    echo json_encode(["success" => true, "msg" => ""]);
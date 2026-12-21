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

    if (!checkDostup($user, "ADD_LEADER")) {
        exit(json_encode(["success" => false, "msg" => "Недостаточно прав для выполнения этого действия"]));
    }

    if (empty($_POST["idvk"]) || empty($_POST["idds"]) || empty($_POST["idacc"]) || empty($_POST["rank"]) || empty($_POST["fraction"]) || empty($_POST["reason"]) || empty($_POST["postdate"])) {
        exit(json_encode(["success" => false, "msg" => "Все поля обязательны для заполнения."]));
    }


    $vkid = $_POST["idvk"];
    $idds = $_POST["idds"];
    $idacc = $_POST["idacc"];
    $rank = $_POST["rank"];
    $fraction = $_POST["fraction"];
    $reason = $_POST["reason"];
    $postdate = $_POST["postdate"];

    if (empty($_SESSION["server"])) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка получения сервера"]));
    }

    $server = $_SESSION["server"];

    if ($server !== $user["primeServer"] and !$user["admin"]) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка доступа к серверу"]));
    }
    if (!isValidInput($vkid, $idds, $idacc, $rank, $fraction, $postdate)) {
        exit(json_encode(["success" => false, "msg" => "Ошибка валидации данных. Обратитесь к разработчикам."]));
    }
    if (!verifRank($rank, $fraction)) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка фракции и ранга"]));
    }
    if (strtotime(date("Y-m-d")) < strtotime($postdate)) {
        exit(json_encode(["success" => false, "msg" => "Дата постановления не может быть такой"]));
    }
    if (!checkDostupFraction($user["spheres"], $fraction, $user["admin"])) {
        exit(json_encode(["success" => false, "msg" => "Нет доступа!"]));
    }
    if (!checkFreeLeader($fraction, $rank, $server)) {
        exit(json_encode(value: ["success" => false, "msg" => "Данная должность уже занята"]));
    }

    $sphereFraction = getSphereOnFraction($fraction, $server);

    $queryFrac = $DB->prepare("SELECT * FROM fractions WHERE idfrac = ?");
    $queryFrac->execute([$fraction]);
    $resFrac = $queryFrac->fetchAll();

    if (!$sphereFraction or empty($resFrac)) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка получения фракции"]));
    }

    $sphereFraction = $sphereFraction["idsphere"];
    // Оставлен вариант при котором пользователь, вносимый как руководитель, не будет иметь привязанный вк или дискорд

    $regVK = checkRegUser("vk", $vkid);
    $regDS = checkRegUser("ds", $idds);
    try {
        $DB->beginTransaction();
        if ($regDS and $regVK) {
            if ($regVK["id"] == $regDS["id"] and $regDS["idds"] == $regVK["idds"] and $regDS["vkid"] == $regVK["vkid"]) {
                if ($regVK["sphereid"] == NULL) {
                    $leaderID = addNewLeader($regVK, $rank, $resFrac[0], $server, $idacc, $postdate, $reason);
                    updateUser($server, $sphereFraction, $postdate, $regVK["id"]);
                } else {
                    exit(json_encode(["success" => false, "msg" => "Пользователь уже на должности!<br>Пользователь: <a href='/profile.php?id={$regVK["id"]}'>{$regVK["nick"]}[ID: {$regVK["id"]}]</a>"]));
                }
            } else {
                exit(json_encode( ["success" => false, "msg" => "Ошибка добавления. Соцсети привязаны к разным аккаунтам"]));
            }
        } else {
            if (!$regVK and !$regDS) {
                if (!empty($vkid) and !empty($idds)) {
                    if (empty($_POST["nick"])) {
                        exit(json_encode(["success" => false, "msg" => "Ошибка получения ника!"]));
                    }
                    $nick = trim($_POST["nick"]);
                    if (!preg_match("#[A-Z][a-zA-z]+_[A-Z][a-zA-Z]+#", $nick)) {
                        exit(json_encode(["success" => false, "msg" => "Ошибка формата ника!"]));
                    }
                    $userIDNew = addNewUser($idds, $vkid, $nick, $sphereFraction, $server, $postdate);
                    $leaderID = addNewLeader(userforid($userIDNew), $rank, $resFrac[0], $server, $idacc, $postdate, $reason);
                } else {
                    exit(json_encode( ["success" => false, "msg" => "Для добавления нового пользователя необходимо указать Дискорд и ВК!"]));
                }
            } else {
                $user = ($regDS ? $regDS : $regVK);
                if ($user["sphereid"] == NULL) {
                    $leaderID = addNewLeader($user, $rank, $resFrac[0], $server, $idacc, $postdate, $reason);
                    updateUser($server, $sphereFraction, $postdate, $user["id"]);
                } else {
                    exit(json_encode(["success" => false, "msg" => "Пользователь уже на должности!<br>Пользователь: <a href='/profile.php?id={$user["id"]}'>{$user["nick"]}[ID: {$user["id"]}]</a>"]));
                }
            }
        }
        echo json_encode(value: ["success" => true, "msg" => "Руководитель успешно добавлен!", "leaderID" => $leaderID]);
        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка создания руководителя! Обратитесь к администрации сайта"]));
    } 
    function addNewLeader($userAdd, $rank, $fraction, $server, $idacc, $postdate, $reason) {
        global $DB, $user;

        $serverInfo = getInfoAboutServer($server);

        if ($rank == 9) {
            $standartBalls = ($fraction["isGos"] ? $serverInfo["ZAM_GOS_STANDART_BALLS"] : $serverInfo["ZAM_NEL_STANDART_BALLS"]);
        } else {
            $standartBalls = ($fraction["isGos"] ? $serverInfo["LEAD_GOS_STANDART_BALLS"] : $serverInfo["LEAD_NEL_STANDART_BALLS"]);
        }

        $query = $DB->prepare("INSERT INTO `leaders`(`iduser`, `nickleader`, `idAccount`, `serverLeader`, `rank`, `vidfrac`, `postdate`, `postreason`, `balls`) 
        VALUES (?,?,?,?,?,?,?,?,?)");
        $query->execute([$userAdd["id"],$userAdd["nick"], $idacc, $server, $rank, $fraction["idfrac"], $postdate, $reason, $standartBalls]);

        $leaderID = $DB->lastInsertId();

        addlogleader($leaderID, $user["id"], "ADD_LEADER", $server,NULL, "Игрок", "{$rank} {$fraction["fullname"]}");

        return $leaderID;
    }
    function addNewUser($idds, $vkid, $nick, $sphere, $server, $postdate) {
        global $DB;
        $query = $DB->prepare("INSERT INTO `users`(`idds`, `vkid`, `nick`, `primeServer`, `roleid`, `sphereid`,`typereg`, `dateChangeRole`) VALUES (?,?,?,?,?,?,?,?)");
        $query->execute([$idds, $vkid, $nick, $server, 2, $sphere, 2, $postdate]);
        
        downloadAvatar($idds);

        return $DB->lastInsertId();
    }
    function updateUser($server, $sphere, $postdate, $userID) {
        global $DB;
        $query = $DB->prepare("UPDATE `users` SET `primeServer`= ?,`roleid`= ?,`sphereid`= ?,`dateChangeRole`= ? WHERE id = ?");
        $query->execute([$server, 2, $sphere, $postdate, $userID]);
    }
    function checkFreeLeader($fraction, $rank, $server){
        global $DB;
        if ($rank == 9 or $rank == 12) {
            return true;
        } else {
            $query = $DB->prepare("SELECT * FROM leaders WHERE `rank` = ? and `serverLeader` = ? and `vidfrac` = ? and `active` = '1'");
            $query->execute([$rank, $server, $fraction]);
            $res = $query->fetchAll();
            if (count($res) == 0) {
                return true;
            }
        }
        return false;
    }
    function verifRank($rank, $fraction)
    {
        if ($rank == 11 and $fraction > 100) {
            return true;
        }
        if ($rank <= 10 and ($fraction < 100 or ($fraction >= 601 && $fraction <= 617))) {
            return true;
        }
        if ($rank == 12 and $fraction == 201) {
            return true;
        }
        return false;
    }
    function isValidInput($vkid, $idds, $idacc, $rank, $fraction, $postdate) {
        return (empty($idds) || preg_match("/^\d+$/", $idds)) &&
            (empty($vkid) || preg_match("/^\d+$/", $vkid)) &&
            preg_match("/^\d+$/", $idacc) &&
            ($rank <= 12 && $rank >= 9) &&
            (($fraction >= 1 && $fraction <= 32) || ($fraction >= 101 && $fraction <= 103) || ($fraction >= 601 && $fraction <= 617) || $fraction == 201) && 
            validateDate($postdate, "Y-m-d");
    }
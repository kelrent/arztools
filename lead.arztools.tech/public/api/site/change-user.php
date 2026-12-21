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
    if (empty($_POST["userid"]) or empty($_POST["nick"]) or empty($_POST["roleid"])) {
        exit;
    }

    header('Content-type: application/json');

    if (!checkDostup($user, "CHANGE_USER")) { 
        exit(json_encode(["success" => false, "msg" => "Недостаточно доступа!"]));
    }
    $profileid = $_POST["userid"];

    $userload = userforid($profileid);
    $error = "";
    $nickChange = false;


    if (empty($userload)) {
        exit(json_encode(["success" => false, "msg" => "Ошибка поиска пользователя!"]));
    }
    $iduser = $userload["id"];

    if ($iduser == $user["id"] && $userload["admin"] == 0) {
        exit(json_encode(["success" => false, "msg" => "Нельзя редактировать самого себя!"]));
    }
    $dolj = (int)trim($_POST["roleid"]);
    $spheresOnPost = trim($_POST["sphere"]); // 1;2;3;
    $dateChange = date("Y-m-d");
    $serverOnPost = $_POST["server"] ?? NULL;
    $nick = $userload["nick"];
    $newnick = trim($_POST["nick"]);

    $server = (!empty($_SESSION["server"]) ? $_SESSION["server"] : 0);

    if ($dolj == $userload["roleid"] and $spheresOnPost == $userload["sphereid"] and ($userload["primeServer"] == $serverOnPost or (empty($userload["primeServer"]) and empty($serverOnPost))) and $nick == $newnick) {
        exit(json_encode(["success" => false, "msg" => "Не выбраны элементы для обновления!"]));
    }
    try {
        $DB->beginTransaction();
        if ($nick != $newnick) {
            if (preg_match("#[A-Z][a-zA-z]+_[A-Z][a-zA-Z]+#",$newnick)) {
                $nowdate = date("Y-m-d H:i:s");
                $query = $DB->prepare("UPDATE `users` SET `nick` = ?, `lastchangenick` = ? WHERE `id`= ?");
                $query->execute([$newnick, $nowdate, $iduser]);

                addloguser($iduser, $user["id"], "CHANGE_USER_NICK", $server, $userload["nick"], $newnick);

                $query = $DB->prepare("UPDATE `leaders` SET `nickleader` = ? WHERE `iduser`= ? and active = 1");
                $query->execute([$newnick, $iduser]);

                $nickChange = true;
                $DB->commit();
                exit(json_encode(["success" => true, "msg" => "Ник успешно изменен!"]));
            } else {
                exit(json_encode(["success" => false, "msg" => "Ник неверного формата!"]));
            }
        }

        if (($serverOnPost != $userload["primeServer"] or $user["primeServer"] != $userload["primeServer"]) and !empty($userload["primeServer"]) and !$user["admin"]) {
            exit(json_encode(["success" => false, "msg" => "Ошибка доступа!"]));
        }
        $query = $DB->prepare("SELECT * FROM roles WHERE idrole = ?");
        $query->execute([$dolj]);
        $res = $query->fetchAll(); 

        $role = $res[0];

        $userload["spheres"] = get_spheres($userload["sphereid"]);

        $oldRoles = getScrRoleUser($userload);
        if (!$userload["canChangeRole"] or !$role["canChangeRole"]) {
            exit(json_encode(["success" => false, "msg" => "Данную роль нельзя изменить!"]));
        } else {
            $server_names = getFormatedServerList();
            
            if (!empty($role["spheresForRole"])) {
                $values = rtrim($role["spheresForRole"], ';');
                $valuesArray = explode(';', $values);
                $conditions = array_map(function($value) {
                    return "idsphere = $value";
                }, $valuesArray);
                $sphereQuery = implode(' OR ', $conditions);
                $query = $DB->prepare("SELECT * FROM spheres WHERE $sphereQuery");
                $query->execute();

                $sheresChange = rtrim($spheresOnPost, ';');
                $sheresChangeMass = explode(';', $sheresChange);
                $dostup = true;
                $sqlNoNull = false;
                foreach($sheresChangeMass as $v) {
                    $roleInUser = false;
                    while ($row = $query->fetch()) {
                        $sqlNoNull = true;
                        if ($row["idsphere"] == $v) {
                            $roleInUser = true;
                            break;
                        }
                    }
                    if (!$roleInUser) {
                        $dostup = false;
                        break;
                    }
                }
                if (($sqlNoNull and !empty($sheresChange)) or (!$sqlNoNull and empty($sheresChange))) {
                    if (!$dostup and !$user["admin"]) {
                        exit(json_encode(["success" => false, "msg" => "Недостаточно прав #1!"])); // Когда сфера не подходит для роли
                    }
                    if ($role["stage"] >= $user["stage"] and !$user["admin"]) {
                        exit(json_encode(["success" => false, "msg" => "Недостаточно прав #2!"])); // когда роль ниже выдаваемой
                    }
                    $dostup2 = true;
                    foreach($sheresChangeMass as $v) {
                        $sphereEst = false;
                        if (checkDostupSphere($user["spheres"], $v, $user["admin"])) {
                            $sphereEst = true;
                            break;
                        }
                        if (!$sphereEst) {
                            $dostup2 = false;
                            foreach($userload["spheres"] as $sf) {
                                if ($v == $sf["idsphere"]) {
                                    $dostup2 = true;
                                    break;
                                }
                            }
                        }
                    }
                    if (!$dostup2 and !$user["admin"]) {
                        exit(json_encode(["success" => false, "msg" => "Недостаточно прав #3!"])); // Когда у тебя нет сферы которую выдаешь
                    }
                    if ($role["needServerSet"]) {
                        $query = $DB->prepare("UPDATE `users` SET `roleid` = ?, `sphereid` = ?, dateChangeRole = ?, `primeServer` = ? WHERE `id`= ?");
                        $query->execute([$dolj, $spheresOnPost, $dateChange, $serverOnPost, $iduser]);
                        if ($userload["primeServer"] != $serverOnPost) {
                            addloguser($iduser, $user["id"], "CHANGE_SERVER", $server,(!empty($userload["primeServer"]) ? "{$server_names[$userload["primeServer"]]["name"]} [{$userload["primeServer"]}]" : "Не установлен"), "{$server_names[$serverOnPost]["name"]} [{$serverOnPost}]");
                        }
                    } else {
                        $query = $DB->prepare("UPDATE `users` SET `roleid` = ?, `sphereid` = ?, dateChangeRole = ?, `primeServer` = NULL WHERE `id`= ?");
                        $query->execute([$dolj, $spheresOnPost, $dateChange, $serverOnPost, $iduser]);
                        if ($userload["primeServer"] != $serverOnPost) {
                            addloguser($iduser, $user["id"], "CHANGE_SERVER", $server,(!empty($userload["primeServer"]) ? "{$server_names[$userload["primeServer"]]["name"]} [{$userload["primeServer"]}]" : "Не установлен"), "{$server_names[$serverOnPost]["name"]} [{$serverOnPost}]");
                        }
                    }
                    $newUserLoad = userforid($profileid);
                    $newUserLoad["spheres"] = get_spheres($newUserLoad["sphereid"]);
                    addloguser($iduser, $user["id"], "CHANGE_ROLES", $server,$oldRoles, getScrRoleUser($newUserLoad));
                } else {
                    exit(json_encode(["success" => false, "msg" => "Ошибка запроса!"]));// Когда запрос пустой и есть сферы для выдачи или когда запрос не пустой и нет сфер для выдачи
                }
            } else {
                if ($role["needServerSet"]) {
                    $query = $DB->prepare("UPDATE `users` SET `roleid` = ?, `sphereid` = NULL, `primeServer` = ?, dateChangeRole = ? WHERE `id`= ?");
                    $query->execute([$dolj, $serverOnPost, $dateChange, $iduser]);
                } else {
                    $query = $DB->prepare("UPDATE `users` SET `roleid` = ?, `sphereid` = NULL, `primeServer` = NULL, dateChangeRole = ? WHERE `id`= ?");
                    $query->execute([$dolj, $dateChange, $iduser]);
                }
                if ($userload["primeServer"] != $serverOnPost) {
                    addloguser($iduser, $user["id"], "CHANGE_SERVER", $server,(!empty($userload["primeServer"]) ? "{$server_names[$userload["primeServer"]]["name"]} [{$userload["primeServer"]}]" : "Не установлен"), (!empty($serverOnPost) ? "{$server_names[$serverOnPost]["name"]} [{$serverOnPost}]" : "Не установлен"));
                }
                addloguser($iduser, $user["id"], "CHANGE_ROLES", $server,$oldRoles, $role["srcrole"]);
            }
        }
        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка изменения пользователя! Обратитесь к администрации сайта"]));
    }
    echo json_encode( ["success" => true, "msg" => "Пользователь успешно изменен!"] );
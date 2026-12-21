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

    if (!checkDostup($user, "CHANGE_SETTINGS")) {
        exit(json_encode(["success" => false, "msg" => "Недостаточно прав для выполнения этого действия"]));
    }
    if (empty($_SESSION["server"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка получения сервера"]));
    }

    if (!isset($_POST["roleID"]) or !isset($_POST["roleName"]) or !isset($_POST["roleBFF"]) or !isset($_POST["rolePrefix"]) or !isset($_POST["roleStage"]) or !isset($_POST["rolePermissions"]) or !isset($_POST["roleSpheres"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка запроса"]));
    }

    $server = $_SESSION["server"];

    $roleid = $_POST["roleID"];

    $query = $DB->prepare("SELECT * FROM spheres WHERE idServer = ?");
    $query->execute([$server]);
    $role = $query->fetch();

    if (empty($role)) {
        exit(json_encode(["success" => false, "msg" => "Роль не найдена"]));
    }

    if ($role["idServer"] <> $server) {
        exit(json_encode(["success" => false, "msg" => "Нет доступа"]));
    }

    $query = $DB->prepare("SELECT * FROM spheres WHERE idServer = ?");
    $query->execute([$server]);
    $spheres = $query->fetchAll(); 

    $spheresInPost = explode(";", $_POST["roleSpheres"]);
    $spheresInPost = array_diff($spheresInPost, array(''));

    $spheresExist = true;
    foreach($spheresInPost as $v) {
        $exist = false;
        foreach($spheres as $sp) {
            if ($sp["idsphere"] == $v) {
                $exist = true;
                break;
            }
        }
        if (!$exist) {
            $spheresExist = false;
            break;
        }
    }  

    $permInPost = explode(";", $_POST["rolePermissions"]);
    $permInPost = array_diff($permInPost, array(''));

    $permExist = true;
    foreach($permInPost as $v) {
        $exist = false;
        foreach($permisionRoleList as $perm => $permVal) {
            if ($perm == $v) {
                $exist = true;
                break;
            }
        }
        if (!$exist) {
            $permExist = false;
            break;
        }
    }

    if (!is_numeric((int)$_POST["roleStage"]) or !$permExist or !$spheresExist) {
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка запроса"]));
    }

    $query = $DB->prepare("SELECT * FROM permisions WHERE idrole = ?");
    $query->execute([$roleid]);
    $permisions = $query->fetch();

    $name = $_POST["roleName"]; 
    $bff = $_POST["roleBFF"]; 
    $prefix = $_POST["rolePrefix"];
    $stage = $_POST["roleStage"];
    $spheres = $_POST["roleSpheres"];

    if ($stage <= 3 or $stage >= 99) {
        exit(json_encode(value: ["success" => false, "msg" => "Позиция не может быть меньше 3 и больше 99"]));
    }

    try {
        $DB->beginTransaction();
        if (empty($permisions)) {
            $query = $DB->prepare("INSERT INTO `permisions`(`idrole`, `ADD_LEADER`, `CHANGE_LEADER`, `REMOVE_LEADER`, `SHOW_LEADER`, `UP_LEADER`, `CHANGE_USER`, `REMOVE_USER`, `CHANGE_MY_NICK`, `RUK_SERVER`, `ITS_LEADER`, `SHOW_FRACTIONS`, `ITS_ADMIN`, `CHANGE_SETTINGS`) 
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
            $query->execute([
                $roleid, 
                (int)in_array("ADD_LEADER", $permInPost), 
                (int)in_array("CHANGE_LEADER", $permInPost), 
                (int)in_array("REMOVE_LEADER", $permInPost), 
                (int)in_array("SHOW_LEADER", $permInPost), 
                (int)in_array("UP_LEADER", $permInPost), 
                (int)in_array("CHANGE_USER", $permInPost), 
                (int)in_array("REMOVE_USER", $permInPost), 
                0, 
                0, 
                0, 
                (int)in_array("SHOW_FRACTIONS", $permInPost), 
                (int)in_array("ITS_ADMIN", $permInPost), 
                (int)in_array("CHANGE_SETTINGS", $permInPost)
            ]);
        } else {
            $query = $DB->prepare("UPDATE `permisions` SET `ADD_LEADER`=?,`CHANGE_LEADER`=?,`REMOVE_LEADER`=?,`SHOW_LEADER`=?,`UP_LEADER`=?,`CHANGE_USER`=?,`REMOVE_USER`=?,`CHANGE_MY_NICK`=?,`RUK_SERVER`=?,`ITS_LEADER`=?,`SHOW_FRACTIONS`=?,`ITS_ADMIN`=?,`CHANGE_SETTINGS`=? WHERE `idperm` = ?");
            $query->execute([
                (int)in_array("ADD_LEADER", $permInPost), 
                (int)in_array("CHANGE_LEADER", $permInPost), 
                (int)in_array("REMOVE_LEADER", $permInPost), 
                (int)in_array("SHOW_LEADER", $permInPost), 
                (int)in_array("UP_LEADER", $permInPost), 
                (int)in_array("CHANGE_USER", $permInPost), 
                (int)in_array("REMOVE_USER", $permInPost), 
                0, 
                0, 
                0, 
                (int)in_array("SHOW_FRACTIONS", $permInPost), 
                (int)in_array("ITS_ADMIN", $permInPost), 
                (int)in_array("CHANGE_SETTINGS", $permInPost), 
                $permisions["idperm"]
            ]);
        }

        $query = $DB->prepare("UPDATE `roles` SET `rolename`=?,`bffrole`=?,`srcrole`=?,`stage`=?,`spheresForRole`=? WHERE `idrole` = ?");
        $query->execute([$name, $bff, $prefix, $stage, $spheres, $roleid]);

        echo json_encode(["success" => true, "msg" => "Роль успешно изменена!"]);

        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка изменения! Обратитесь к администрации сайта"]));
    }
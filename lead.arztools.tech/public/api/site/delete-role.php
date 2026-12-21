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

    if (!isset($_POST["roleid"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка запроса"]));
    }

    $server = $_SESSION["server"];

    $roleid = $_POST["roleid"];

    $query = $DB->prepare("SELECT * FROM roles WHERE idrole = ?");
    $query->execute([$roleid]);
    $role = $query->fetch();

    if (empty($role)) {
        exit(json_encode(["success" => false, "msg" => "Роль не найдена"]));
    }

    if ($role["idServer"] <> $server) {
        exit(json_encode(["success" => false, "msg" => "Нет доступа"]));
    }

    try {
        $DB->beginTransaction();

        $query = $DB->prepare("UPDATE `users` SET `sphereid` = NULL, `roleid` = '1', `primeServer` = NULL, `dateChangeRole` = ? WHERE `roleid`= ?");
        $query->execute([date("Y-m-d H:i:s"), $roleid]);

        $query = $DB->prepare("DELETE FROM `roles` WHERE idrole = ?");
        $query->execute([$roleid]);

        $query = $DB->prepare("DELETE FROM `permisions` WHERE idrole = ?");
        $query->execute([$roleid]);

        echo json_encode(["success" => true, "msg" => "Роль успешно удалена!"]);

        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка удаление роли! Обратитесь к администрации сайта"]));
    }
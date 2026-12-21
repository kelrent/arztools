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
        exit(json_encode(value: ["success" => false, "msg" => "Ошибка получения сервера"]));
    }

    // Не пустое (В Форме полюбому все заполнено)
    if (!isset($_POST["gosLeaderPoints"]) or !isset($_POST["gosLeaderReprimands"]) or !isset($_POST["gosLeaderWarnings"]) 
    or !isset($_POST["gosDeputyPoints"]) or !isset($_POST["gosDeputyReprimands"]) or !isset($_POST["gosDeputyWarnings"]) 
    or !isset($_POST["ilegalLeaderPoints"]) or !isset($_POST["ilegalLeaderReprimands"]) or !isset($_POST["ilegalLeaderWarnings"]) 
    or !isset($_POST["ilegalDeputyPoints"]) or !isset($_POST["ilegalDeputyReprimands"]) or !isset($_POST["ilegalDeputyWarnings"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка запроса"]));
    }

    // Все должно быть числом
    if (!is_numeric($_POST["gosLeaderPoints"]) or !is_numeric($_POST["gosLeaderReprimands"]) or !is_numeric($_POST["gosLeaderWarnings"]) 
    or !is_numeric($_POST["gosDeputyPoints"]) or !is_numeric($_POST["gosDeputyReprimands"]) or !is_numeric($_POST["gosDeputyWarnings"]) 
    or !is_numeric($_POST["ilegalLeaderPoints"]) or !is_numeric($_POST["ilegalLeaderReprimands"]) or !is_numeric($_POST["ilegalLeaderWarnings"]) 
    or !is_numeric($_POST["ilegalDeputyPoints"]) or !is_numeric($_POST["ilegalDeputyReprimands"]) or !is_numeric($_POST["ilegalDeputyWarnings"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка запроса"]));
    }

    $gosLeaderPoints        = round(abs($_POST["gosLeaderPoints"]));
    $gosLeaderReprimands    = round(abs($_POST["gosLeaderReprimands"]));
    $gosLeaderWarnings      = round(abs($_POST["gosLeaderWarnings"]));
    $gosDeputyPoints        = round(abs($_POST["gosDeputyPoints"]));
    $gosDeputyReprimands    = round(abs($_POST["gosDeputyReprimands"]));
    $gosDeputyWarnings      = round(abs($_POST["gosDeputyWarnings"]));
    $ilegalLeaderPoints     = round(abs($_POST["ilegalLeaderPoints"]));
    $ilegalLeaderReprimands = round(abs($_POST["ilegalLeaderReprimands"]));
    $ilegalLeaderWarnings   = round(abs($_POST["ilegalLeaderWarnings"]));
    $ilegalDeputyPoints     = round(abs($_POST["ilegalDeputyPoints"]));
    $ilegalDeputyReprimands = round(abs($_POST["ilegalDeputyReprimands"]));
    $ilegalDeputyWarnings   = round(abs($_POST["ilegalDeputyWarnings"]));

    $server = $_SESSION["server"];
    
    try {
        $DB->beginTransaction();
        $query = $DB->prepare("UPDATE `servers` SET 
        `LEAD_GOS_MAX_VIGS`= ?,`LEAD_GOS_MAX_PREDS`= ?,`ZAM_GOS_MAX_VIGS`= ?,`ZAM_GOS_MAX_PREDS`= ?,
        `LEAD_NEL_MAX_VIGS`= ?,`LEAD_NEL_MAX_PREDS`= ?,`ZAM_NEL_MAX_VIGS`= ?,`ZAM_NEL_MAX_PREDS`= ?,
        `LEAD_GOS_STANDART_BALLS`= ?,`ZAM_GOS_STANDART_BALLS`= ?,`LEAD_NEL_STANDART_BALLS`= ?,`ZAM_NEL_STANDART_BALLS`= ? 
        WHERE idServer = ?");
        $query->execute([
            $gosLeaderReprimands, $gosLeaderWarnings, $gosDeputyReprimands, $gosDeputyWarnings,
            $ilegalLeaderReprimands, $ilegalLeaderWarnings, $ilegalDeputyReprimands, $ilegalDeputyWarnings,
            $gosLeaderPoints, $gosDeputyPoints, $ilegalLeaderPoints, $ilegalDeputyPoints,
            $server
        ]);

        echo json_encode(["success" => true, "msg" => "Настройки успешно сохранены!"]);
        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка изменения! Обратитесь к администрации сайта"]));
    }
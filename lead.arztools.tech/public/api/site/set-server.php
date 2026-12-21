<?
    session_start();
    require_once("../../assets/assets.php");
    require_once("../../assets/functions.php");
    require_once("../../../connection.php");
    $auth = authuser();
    if ($auth["auth"]) {
        $user = $auth["user"];
        if (!empty($_POST["server"])) {
            if (checkDostup($user, "CHANGE_SERVER")) { 
                $serverid = $_POST["server"];
                header('Content-type: application/json');
                
                $server_names = getFormatedServerList();
                if (array_key_exists($serverid, $server_names) and $server_names[$serverid]["active"]) {
                    if ($_POST["set"] == "true") {
                        $query = $DB->prepare("UPDATE `users` SET `primeServer` = ? WHERE `id`= ?");
                        $query->execute([$serverid, $user["id"]]);
                    }
                    $_SESSION["server"] = $serverid;
                    echo json_encode( ["success" => true, "msg" => "Сервер отображения изменен"] );
                } else {    
                    echo json_encode( ["success" => false, "msg" => "Сервер недоступен для выбора!"] );
                }
            }
        }
    }
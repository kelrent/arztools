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
    if (empty($_POST["roleid"]) or empty($_POST["userid"]) or empty($_POST["server"])) {
        exit;
    }
    if (!checkDostup($user, "CHANGE_USER")) { 
        exit;
    }
    $serverLoad = NULL;
    if (!empty($_POST["server"])) {
        $serverLoad = $_POST["server"];
    }
    if (!$user["admin"] and $serverLoad != $user["primeServer"]) {
        $serverLoad = $user["primeServer"];
    }
    $roleid = $_POST["roleid"];
    $userid = $_POST["userid"];

    $userload = userforid($_POST["userid"]);

    $spheresIn = get_spheres($userload["sphereid"]);

    $query = $DB->prepare("SELECT * FROM roles WHERE idrole = ?");
    $query->execute([$roleid]);
    $res = $query->fetchAll(); 

    $role = $res[0];

    $server_names = getFormatedServerList();
    ?><div class="mb-2"><?
    if (!empty($role["spheresForRole"])) { ?>
        <label for="sphere" class="form-label">Сфера</label>
        <select id="example-getting-started" class="form-select" name="sphere" id="sphere" required multiple="multiple">
        <?
            $values = rtrim($role["spheresForRole"], ';');
            $valuesArray = explode(';', $values);
            $conditions = array_map(function($value) {
                return "idsphere = $value";
            }, $valuesArray);
            $sphereQuery = implode(' OR ', $conditions);
            $query = $DB->prepare("SELECT * FROM spheres WHERE $sphereQuery");
            $query->execute();   
            while ($row = $query->fetch()) { 
                $roleInUser = false;
                foreach($spheresIn as $v) {
                    if ($row["idsphere"] == $v["idsphere"]) {
                        $roleInUser = true;?>
                        <option value="<?= $row["idsphere"]?>" selected <?=checkDostupSphere($user["spheres"], $row["idsphere"], $user["admin"]) ? '' : "disabled"?>><?= $row["namesphere"] ?><?=$user["admin"] ? ($row["projectType"] == 1 ? " [ARZ]" : " [Rodina]") : ""?></option>
                        <?
                        break;
                    }
                }
                if (!$roleInUser) { 
                    $dostup = checkDostupSphere($user["spheres"], $row["idsphere"], $user["admin"]);
                    if ($dostup) {?>
                    <option value="<?= $row["idsphere"]?>" <?=$dostup ? '' : "disabled"?>><?= $row["namesphere"] ?><?=$user["admin"] ? ($row["projectType"] == 1 ? " [ARZ]" : " [Rodina]") : ""?></option>
                <? }
                }
            } 
        ?>                                                   
        </select>
        <div class="invalid-feedback">
            Не выбрана сфера!
        </div>
    <? } ?>
    </div>
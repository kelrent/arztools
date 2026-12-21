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
    if  (empty($_POST["server"]) or empty($_POST["userid"])) {
        exit;
    }
    if (!checkDostup($user, "CHANGE_USER")) { 
        exit;
    }

    $serverLoad = $_POST["server"];

    if (!$user["admin"] and $serverLoad != $user["primeServer"]) {
        $serverLoad = $user["primeServer"];
    }

    $userload = userforid($_POST["userid"]);
    $roles = getAllRoles($serverLoad);

    ?>
    <div class="mb-2">
        <label for="role" class="form-label">Должность</label>
        <select class="form-select" name="role" <?=!$userload["canChangeRole"] ? "disabled" : ""?> id="role" required>
            <option selected disabled value="">Выберите...</option>
            <? foreach ($roles as $v) {
                if ((($v["stage"] < $user["stage"] or $user["admin"] == 1) and $v["canChangeRole"] and $userload["canChangeRole"]) or (!$userload["canChangeRole"] and $v["idrole"] == $userload["roleid"])) {?>
                    <option <?= $v["idrole"] == $userload["roleid"] ? "selected" : "" ?> value="<?= $v["idrole"] ?>"><?= $v["rolename"] ?></opt>
                <? }
            } ?>
        </select>
        <div class="invalid-feedback">
            Не выбрана должность!
        </div>
    </div>
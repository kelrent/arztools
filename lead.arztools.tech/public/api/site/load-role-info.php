<?
    session_start();
    require_once("../../assets/functions.php");
    require_once("../../../connection.php");
    $auth = authuser();

    if (!$auth["auth"]) {
        exit;
    }

    $user = $auth["user"];

    if (!checkDostup($user, "CHANGE_SETTINGS")) {
        exit(json_encode(["success" => false, "msg" => "Недостаточно прав для выполнения этого действия"]));
    }
    if (empty($_SESSION["server"])) {
        exit(json_encode(["success" => false, "msg" => "Ошибка получения сервера"]));
    }
    $server = $_SESSION["server"];

    $query = $DB->prepare("SELECT * FROM spheres WHERE idServer = ?");
    $query->execute([$server]);
    $spheres = $query->fetchAll(); 

    if (!empty($_POST["roleid"])) {
        $roleid = $_POST["roleid"];

        $query = $DB->prepare("SELECT * FROM `roles` WHERE `idrole` = ?");
        $query->execute([$roleid]);
        $role = $query->fetch();

        if (!empty($role)) { 
            $spheresInRole = explode(";", $role["spheresForRole"]);

            $query = $DB->prepare("SELECT * FROM permisions WHERE idrole = ?");
            $query->execute([$roleid]);
            $permisionRole = $query->fetch(); 

            ?>
            <input type="hidden" id="roleid" value="<?=$role["idrole"]?>">
            <div class="mb-3">
                <label for="roleNameInput" class="form-label">Название роли</label>
                <input type="text" class="form-control" id="roleNameInput" value='<?=$role["rolename"]?>' placeholder="Например, Куратор или ЗГС" required>
            </div>
            <div class="mb-3">
                <label for="rolebffInput" class="form-label">Сокращение роли</label>
                <input type="text" class="form-control" id="rolebffInput" value='<?=$role["bffrole"]?>' placeholder="Например, для Следящий ГОС - След.ГОС" required>
            </div>
            <div class="mb-3">
                <label for="roleScrInput" class="form-label">Префикс роли</label>
                <input type="text" class="form-control" id="roleScrInput" value='<?=$role["srcrole"]?>' placeholder="Например, для Следящий ГОС - След (Без указания сфер)" required>
            </div>
            <div class="mb-3">
                <label for="roleStageInput" class="form-label">Позиция роли</label>
                <input type="text" class="form-control" id="roleStageInput" value='<?=$role["stage"]?>' placeholder="Указывается числом" required>
            </div>
            <div class="mb-3">
                <label for="rolePermisions" class="form-label">Права роли</label>
                <select id="changePermisionsRole" class="form-select" name="rolePermisions" id="rolePermisions" required multiple="multiple">
                    <? foreach($permisionRoleList as $perm => $namePerm) {
                        $checked = false;
                        if (!empty($permisionRole)) {
                            foreach($permisionRole as $permRole => $valuePerm) {
                                if ($perm == $permRole and $valuePerm == 1) {
                                    $checked = true;
                                    break;
                                }
                            } 
                        } ?>
                        <option value="<?=$perm?>" <?=$checked ? "selected" : ""?>><?=$namePerm?></option>
                    <? } ?>
                </select>
            </div>
            <div class="mb-3">
                <label for="sphere" class="form-label">Привязка к сферам</label>
                <select id="changeRoleSpheres" class="form-select" name="spheres" id="spheres" required multiple="multiple">
                    <? foreach($spheres as $v) {
                        $checked = false;
                        foreach($spheresInRole as $sphere) {
                            if ($v["idsphere"] == $sphere) {
                                $checked = true;
                                break;
                            }
                        } ?>
                        <option value="<?=$v["idsphere"]?>" <?=$checked ? "selected" : ""?>><?=$v["namesphere"]?></option>
                    <? } ?>
                </select>
            </div>
            <button onclick="submitChangeRole()" class="btn main-btn w-100"><i class="bi bi-save me-2"></i>Сохранить</button>
        <? } else { ?>
            <p>Произошла ошибка! Роль не найдена.</p>
        <? } 
    } else { ?>
        <div class="mb-3">
            <label for="roleNameInput" class="form-label">Название роли</label>
            <input type="text" class="form-control" id="roleNameInput" placeholder="Например, Куратор или ЗГС" required>
        </div>
        <div class="mb-3">
            <label for="rolebffInput" class="form-label">Сокращение роли</label>
            <input type="text" class="form-control" id="rolebffInput" placeholder="Например, для Следящий ГОС - След.ГОС" required>
        </div>
        <div class="mb-3">
            <label for="roleScrInput" class="form-label">Префикс роли</label>
            <input type="text" class="form-control" id="roleScrInput" placeholder="Например, для Следящий ГОС - След (Без указания сфер)" required>
        </div>
        <div class="mb-3">
            <label for="roleStageInput" class="form-label">Позиция роли</label>
            <input type="text" class="form-control" id="roleStageInput" placeholder="Указывается числом" required>
        </div>
        <div class="mb-3">
            <label for="rolePermisions" class="form-label">Права роли</label>
            <select id="changePermisionsRole" class="form-select" name="rolePermisions" id="rolePermisions" required multiple="multiple">
                <? foreach($permisionRoleList as $perm => $namePerm) { ?>
                    <option value="<?=$perm?>"><?=$namePerm?></option>
                <? } ?>
            </select>
        </div>
        <div class="mb-3">
            <label for="sphere" class="form-label">Привязка к сферам</label>
            <select id="changeRoleSpheres" class="form-select" name="spheres" id="spheres" required multiple="multiple">
                <? foreach($spheres as $v) { ?>
                    <option value="<?=$v["idsphere"]?>"><?=$v["namesphere"]?></option>
                <? } ?>
            </select>
        </div>
        <button onclick="submitAddRole()" class="btn main-btn w-100"><i class="bi bi-save me-2"></i>Сохранить</button>
    <? }
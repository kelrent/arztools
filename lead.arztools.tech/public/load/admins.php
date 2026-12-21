<? 
    session_start();
    require_once("../assets/functions.php");
    require_once("../../connection.php");

    $auth = authuser();
    if (!$auth["auth"]) {
        header("Location: /");
        exit;
    }

    $user = $auth["user"];
    if (!checkDostup($user, "ITS_ADMIN")) {
        exit;
    }
    if (empty($_SESSION["server"])) { ?>
        <div class="text-center py-5">
            <h3>Не выбран сервер отображения!</h3>
            <a class="btn main-btn" data-bs-toggle="modal" data-bs-target="#changeServer"><i class="fa-solid fa-globe"></i> Выбрать сервер</a>
        </div>
    <? 
        exit;
    }
    $server = $_SESSION["server"];

    $query = $DB->prepare("SELECT * FROM `users` LEFT JOIN roles ON idrole = roleid WHERE stage >= 3 and primeServer = ? ORDER BY `stage` DESC, `sphereid` ASC");
    $query->execute([$server]);
    $i = 0;
    while ($row = $query->fetch()) { 
        $i++;
        if ($i == 1) {?>
        <table class="table table-leader-main" id="filterTable">
            <thead>
                <tr class="table-leader-header">
                    <th scope="col" class="fix-admins-number">#</th>
                    <th scope="col" class="fix-admins"></th>
                    <th scope="col">Ник</th>
                    <th scope="col">Доступ</th>
                    <th scope="col">Сфера</th>
                </tr>
            </thead>
            <tbody>
        <? } 
        $spheres = get_spheres($row["sphereid"]);
        $roleStr = "";
        $count = count($spheres);
        foreach ($spheres as $key => $v) {
            $roleStr .= $v["namesphere"];
            if ($key < $count - 1) {
                $roleStr .= ", ";
            }
            if ((($key + 1) % 2 == 0) && $count > 2) {
                $roleStr .= "<br>";
            }
        }
        ?>
        <tr class="table-leader-block">
            <th valign="middle" scope="row"><?=$i?></th>
            <td valign="middle" class="fix-admins"></td>
            <td valign="middle">
                <div class="d-flex align-items-center">
                    <div class="avatar-in-list me-3">
                        <img src="<?=getAvatar($row["idds"])?>" class="rounded-circle table-leader-avatar">
                        <span class="<?=userOnline($row["lastonline"]) ? "online-marker" : "offline-marker"?>"></span>
                    </div>
                    <a href="/profile.php?id=<?=$row["id"]?>"><?=$row["nick"]?></a>
                </div>
            </td>  
            <td valign="middle"><?=$row["rolename"]?></td>
            <td valign="middle"><?=$roleStr?></td>
        </tr>
    <? } 
    if ($i > 0) {?>
            </tbody>
        </table>
        <script>
            theads = document.querySelectorAll("#filterTable thead");
            theads.forEach(thead => thead.addEventListener("click", evt => getSort(evt)));
        </script>
    <? } else { ?>
        <h5 class="text-center pt-2">Пользователи не найдены.</h5>
    <? } 
?>

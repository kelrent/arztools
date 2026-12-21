<? 
    session_start();
    require_once("../assets/functions.php");
    require_once("../../connection.php");

    $auth = authuser();
    if (!$auth["auth"]) {
        exit;
    }

    $user = $auth["user"];
    if (!checkDostup($user, "ITS_ADMIN")) {
        exit;
    }
    $page = !empty($_GET["page"]) ? $_GET["page"] : 1;
    $nickSearch = !empty($_GET["nick"]) ? trim($_GET["nick"]) : "";
    $offset = ($page - 1)* 18;
    $option = !empty($_GET["load"]) ? $_GET["load"] : "NON";

    $load = "";
    if ($option == "NON") {
        $load = "stage = 1 and ";
    }
    
    $query = $DB->prepare("SELECT * FROM users LEFT JOIN roles ON idrole = roleid WHERE $load (`nick` LIKE ? OR idds = ? OR vkid = ?) ORDER BY id DESC Limit 18 OFFSET ?");
    $query->execute(["%".$nickSearch."%", $nickSearch, $nickSearch, $offset]);
    $queryCount = $DB->prepare("SELECT COUNT(*) FROM users LEFT JOIN roles ON idrole = roleid WHERE $load (`nick` LIKE ? OR idds = ? OR vkid = ?)");
    $queryCount->execute(["%".$nickSearch."%", $nickSearch, $nickSearch]);
    $countusers = $queryCount->fetchColumn();
    $i = 0;
    
    $canUserChange = checkDostup($user, "CHANGE_USER");
    $canLeaderAdd = checkDostup($user, "ADD_LEADER");

    while ($row = $query->fetch()) { $i++; ?>
        <div class="col-lg-4 mb-3">
            <div class="user-card">
                <div class="d-flex align-items-center">
                    <div class="avatar-in-list me-3">
                        <img src="<?=getAvatar($row["idds"])?>" class="rounded-circle user-avatar">
                        <span class="<?=userOnline($row["lastonline"]) ? "online-marker" : "offline-marker"?>"></span>
                    </div>

                    <div class="flex-grow-1">
                        <h5 class="mb-1 text-nowrap">
                            <a <?=$row["remove"] == 1 ? "class='text-body-secondary'" : ""?> href="/profile.php?id=<?=$row["id"]?>"><?=$row["nick"]?></a> <?= $row["stage"] != 1 ? '<i class="fa-solid fa-shield-halved user-shield" data-bs-toggle="tooltips" data-bs-title="У пользователя имеется роль"></i>' : "" ?>
                        </h5>
                        <p class="text-muted small mb-0">Тип регистрации: <?= $row["typereg"] == 1 ? "Регистрация" : "Лидер" ?></p>
                    </div>
                </div>
                <? if ($row["stage"] == 1) { ?>
                    <div class="user-actions">
                            <? if ($canLeaderAdd) { ?>
                                <a data-bs-toggle="tooltips" class="me-1 action-btn" <?= (!empty($row["idds"]) and !empty($row["vkid"])) ? "href='/addleader.php?idds={$row["idds"]}&idvk={$row["vkid"]}' data-bs-title='Назначить на руководство'" : 'data-bs-title="Назначить на руководство невозможно! У пользователя не привязан ВК или Дискорд"'?>><i class="fa-solid fa-user-plus"></i></a>
                            <? } 
                            if ($canUserChange) { ?>
                                <a href="/profile.php?id=<?=$row["id"]?>#changeuser" data-bs-toggle="tooltips" data-bs-title="Изменить пользователя" class="action-btn"><i class="fa-solid fa-pencil"></i></a>
                            <? } ?>
                    </div>
                <? } ?>
            </div>
        </div>
    <? }
    if ($i > 0) { ?>
        <nav class="info-bottom">
            <p class="fs-7">Показано с <?= 18 * ($page-1)+1 ?> по <?= 18 * $page > $countusers ? $countusers : 18 * $page?> из <?= $countusers?> записей</p>
            <?if ($countusers > 18) {?>
            <ul class="pagination justify-content-center">
                <? 
                if ($page > 3) { ?>
                    <li class="page-item"><a class="page-link fs-7" onclick='users("<?=$nickSearch?>", 1,"<?=$option?>")'>1</a></li>
                    <li class="page-item"><a class="page-link fs-7">...</a></li>
                <?}
                for($i = $page - 2; $i <= $page + 2; $i++) { 
                    if ($i > 0 and $countusers-18 > -18) {
                        if ($countusers-18 * $i > -18) {?>
                            <li class="page-item"><a class="page-link fs-7<?= $page == $i ? " active" : ""?>" onclick='users("<?=$nickSearch?>", <?=$i?>,"<?=$option?>")'><?=$i?></a></li>
                        <? }
                    }
                } 
                if ($page + 3 <= ceil($countusers / 18)) { ?>
                    <li class="page-item"><a class="page-link fs-7">...</a></li>
                    <li class="page-item"><a class="page-link fs-7" onclick='users("<?=$nickSearch?>", <?=ceil($countusers / 18)?>,"<?=$option?>")'><?=ceil($countusers / 18)?></a></li>
                <?}?>
            </ul>
            <? }?>
        </nav>
        <script>
            tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltips"]')
            tooltipList = [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl))
        </script> 
    <? } else { ?>
        <h5 class="text-center pt-2">Пользователи не найдены.</h5>
    <? }
?>
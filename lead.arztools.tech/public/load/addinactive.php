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
    if (!checkDostup($user, "CHANGE_LEADER")) {
        exit;
    }
    if (empty($_SESSION["server"])) { ?>
        <div class="text-center py-5">
            <h3>Не выбран сервер отображения!</h3>
            <a class="btn main-btn" data-bs-toggle="modal" data-bs-target="#changeServer"><i class="fa-solid fa-globe"></i> Выбрать сервер</a>
        </div> 
    <? exit;    
    }
    $server = $_SESSION["server"];
    $page = !empty($_GET["page"]) ? $_GET["page"] : 1;
    $nickSearch = !empty($_GET["nick"]) ? $_GET["nick"] : "";
    $offset = ($page - 1)* 20;

    $queryInactive = $DB->prepare("SELECT * FROM `inactives` LEFT JOIN leaders ON leaders.idlead = inactives.idlead LEFT JOIN fractions ON idfrac = vidfrac WHERE serverLeader = ? and nickleader LIKE ? ORDER BY `idinact` DESC Limit 20 OFFSET ?");
    $exetMass = [$server, '%' . $nickSearch . '%', $offset];
    $queryInactive->execute($exetMass);

    $stmtCount = $DB->prepare("SELECT COUNT(*) FROM `inactives` LEFT JOIN leaders ON leaders.idlead = inactives.idlead LEFT JOIN fractions ON idfrac = vidfrac WHERE serverLeader = ? and nickleader LIKE ?");
    $exetMass = [$server, '%' . $nickSearch . '%'];
    $stmtCount->execute($exetMass);
    $countinactive = $stmtCount->fetchColumn();

    $i = 0;
    while($row = $queryInactive->fetch()) { $i++; ?>
        <div class="card mb-3 p-0 inactive-menu">
            <p class="card-header text-center">[LeaderID: <a href="/checklead.php?id=<?=$row["idlead"]?>"><?=$row["idlead"]?></a>] <?=$row["nickleader"]?> | <?=$row["rank"]?> <?=$row["fullname"]?></p>
            <div class="card-body p-0">
                <p class="mb-1 p-2 text-center" style="color: var(--white-color)">
                    Дата неактива: с <?= date("d.m.Y",strtotime($row["firstinactive"]))?> по <?= date("d.m.Y",strtotime($row["lastInactiveBase"]))?>.<br>
                    Причина: <?= $row["reason"]?>.<br>
                    Ссылка на заявление: <?=!empty($row["urlforum"]) ? "<a href='{$row["urlforum"]}' target='_blank'>URL</a>" : "Не оставлено"?>
                    <?=$row["lastInactiveBase"] != $row["lastinactive"] ? "<br><span class='inactive-user'>Неактив завершен досрочно</span>" : ""?>
                </p>
                <div class="btn-group w-100">
                    <? if ($row["status"] == 0) { 
                        $dis = (checkDostupFraction($user["spheres"], $row["vidfrac"])) ? "" : "disabled" ?>
                        <a onclick="acceptInactive(<?=$row['idinact']?>, 1)" class="btn btn-success <?=$dis?>">Одобрить</a>
                        <a onclick="acceptInactive(<?=$row['idinact']?>, 2)" class="btn btn-danger <?=$dis?>">Отказать</a>
                    <? } elseif ($row["status"] == 1) { ?>
                        <a class="btn btn-success disabled">Одобрено <?=$row["usercheck"]?> в <?=date("d.m.Y H:i:s",strtotime($row["accepttime"]))?></a>
                    <?} else {?>
                        <a class="btn btn-danger disabled">Отказано <?=$row["usercheck"]?> в <?=date("d.m.Y H:i:s",strtotime($row["accepttime"]))?></a>
                    <? } ?>
                </div>
            </div>
        </div>
    <? } 
    if ($i > 0) {?>
        <nav class="info-bottom">
            <p>Показано с <?= 20 * ($page-1)+1 ?> по <?= 20 * $page > $countinactive ? $countinactive : 20 * $page?> из <?= $countinactive?> записей</p>
            <? if ($countinactive > 20) {?>
            <ul class="pagination justify-content-center">
                <? 
                    if ($page > 3) { ?>
                        <li class="page-item"><a class="page-link fs-7" onclick='inactive("<?=$_GET["nick"]?>", 1)'>1</a></li>
                        <li class="page-item"><a class="page-link fs-7">...</a></li>
                    <?}
                    for($i = $page - 2; $i <= $page + 2; $i++) { 
                        if ($i > 0 and $countinactive-20 > -20) {
                            if ($countinactive-20 * $i > -20) {?>
                                <li class="page-item"><a class="page-link fs-7<?= $page == $i ? " active" : ""?>" onclick='inactive("<?=$_GET["nick"]?>", <?=$i?>)'><?=$i?></a></li>
                            <?
                            }
                        }
                    } 
                    if ($page + 3 <= ceil($countinactive / 20)) { ?>
                        <li class="page-item"><a class="page-link fs-7">...</a></li>
                        <li class="page-item"><a class="page-link fs-7" onclick='inactive("<?=$_GET["nick"]?>", <?=ceil($countinactive / 20)?>)'><?=ceil($countinactive / 20)?></a></li>
                    <?}
                ?>
            </ul>
            <? }?>
        </nav>
        <script>
            function acceptInactive(id, state) {
                $.post("/api/site/accept-inactive.php", {
                    "idinact": id,
                    "state": state
                }).done(function(data) {
                    if (data.success) {
                        round_success_noti(data.msg);
                        inactive();
                    } else {
                        round_error_noti(data.msg);
                    }
                }).catch(function(data){
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                });
            }
        </script>
    <? } else { ?>
        <h5 class="text-center pt-2">Неактивы не найдены.</h5>
    <?}
?>
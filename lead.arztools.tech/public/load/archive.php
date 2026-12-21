<?php 
    session_start();
    require_once("../assets/functions.php");
    require_once("../../connection.php");
    $auth = authuser();
    if (!$auth["auth"]) {
        exit;
    }
    $user = $auth["user"];
    if (!checkDostup($user, "SHOW_LEADER")) {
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
    $page = round(!empty($_GET["page"]) ? $_GET["page"] : 1);
    $nickSearch = !empty($_GET["nick"]) ? $_GET["nick"] : "";
    $offset = 50 * ($page - 1);
    $frac = (!empty($_GET["fraction"])) ? "AND `leaders`.`vidfrac` = ?" : "";

    $queryLeaders = $DB->prepare("SELECT * FROM `leaders` LEFT JOIN fractions ON leaders.vidfrac = fractions.idfrac LEFT JOIN users ON id = iduser WHERE serverLeader = $server and ((`nickleader` LIKE ? OR `idds` LIKE ?) $frac) AND active = 0 ORDER BY `lastdate` DESC Limit 50 OFFSET ?");
    $exetMass = ['%' . $nickSearch . '%','%' . $nickSearch . '%'];
    if (!empty($_GET["fraction"])) {
        $exetMass[] = $_GET["fraction"];
    }
    $exetMass[] = $offset;
    $queryLeaders->execute($exetMass);

    $stmtCount = $DB->prepare("SELECT COUNT(*) FROM `leaders` LEFT JOIN fractions ON leaders.vidfrac = fractions.idfrac LEFT JOIN users ON id = iduser WHERE serverLeader = $server and ((`nickleader` LIKE ? OR `idds` LIKE ?) $frac) AND active = 0");
    $exetMass = ['%' . $nickSearch . '%','%' . $nickSearch . '%'];
    if (!empty($_GET["fraction"])) {
        $exetMass[] = $_GET["fraction"];
    }
    $stmtCount->execute($exetMass);
    $countrank = $stmtCount->fetchColumn();

    $i = 0;
    while($row = $queryLeaders->fetch()) { $i++; ?>
        <a class="card mb-3" href="/checklead.php?id=<?=$row["idlead"]?>">
            <div class="card-body">
                <div class="d-flex justify-content-between mb-1 flex-wrap">
                    <p class="mb-1">
                        <?= $row["nickleader"] ?>
                    </p>
                    <p class="mb-1">
                        Должность: <?= $row["rank"]?> <?= $row["fullname"] ?>
                    </p>
                </div>
                <p class="mb-1">
                        Баллы: <?= $row["balls"] ?> | Выговоры: <?= $row["vigs"] ?> | Объяснительные: <?= $row["preds"] ?> | Дни срока: <?= daysDifference($row["lastdate"], $row["postdate"])?>/<?=$row["dayssrok"]?>
                </p>
                <hr class="my-2">
                <div class="d-flex justify-content-between">
                    <p class="mb-0">Начало срока: <?= date("d.m.Y", strtotime($row["postdate"])) ?><br>Причина: <?= $row["postreason"] ?></p>
                    <p class="mb-0 text-end">Конец срока: <?= date("d.m.Y", strtotime($row["lastdate"])) ?><br>Причина: <?= $row["lastreason"] ?></p>
                </div>
            </div>
        </a>
    <? } 
    if ($i > 0) {?>
        <nav class="info-bottom">
            <p class="fs-7">Показано с <?= 50 * ($page-1)+1 ?> по <?= 50 * $page > $countrank ? $countrank : 50 * $page?> из <?= $countrank?> записей</p>
            <?if ($countrank > 50) {?>
            <ul class="pagination justify-content-center">
                <? 
                if ($page > 3) { ?>
                    <li class="page-item"><a class="page-link fs-7" onclick='archive("<?=$_GET["nick"]?>", 1,"<?=$_GET["fraction"]?>")'>1</a></li>
                    <li class="page-item"><a class="page-link fs-7">...</a></li>
                <?}
                for($i = $page - 2; $i <= $page + 2; $i++) { 
                    if ($i > 0 and $countrank-50 > -50) {
                        if ($countrank-50 * $i > -50) {?>
                            <li class="page-item"><a class="page-link fs-7<?= $page == $i ? " active" : ""?>" onclick='archive("<?=$_GET["nick"]?>", <?=$i?>,"<?=$_GET["fraction"]?>")'><?=$i?></a></li>
                        <?
                        }
                    }
                } 
                if ($page + 3 <= ceil($countrank / 50)) { ?>
                    <li class="page-item"><a class="page-link fs-7">...</a></li>
                    <li class="page-item"><a class="page-link fs-7" onclick='archive("<?=$_GET["nick"]?>", <?=ceil($countrank / 50)?>,"<?=$_GET["fraction"]?>")'><?=ceil($countrank / 50)?></a></li>
                <?}?>
            </ul>
            <? }?>
        </nav>
    <?} else { ?>
        <h5 class="text-center pt-2">Бывшие руководители не найдены.</h5>
    <?}
?>
<?php 
    session_start();
    require_once("../assets/functions.php");
    require_once("../../connection.php");

    $auth = authuser();
    if (!$auth["auth"]) {
        header("Location: /");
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
    $sphere = !empty($_GET["sphere"]) ? $_GET["sphere"] : (!empty($user["sphereid"]) ? $user["sphereid"] : "ALL");

    $rank = !empty($_GET["rank"]) ? $_GET["rank"] : "10";

    $server = $_SESSION["server"];

    $sphereid = $user["sphereid"];

    if ($sphere != "ALL" and $sphere != "ME") {
        $query = $DB->prepare("SELECT * FROM spheres WHERE idsphere = ?");
        $query->execute([$sphere]);
        $uniqueIds = [];

        while($row = $query->fetch()) {
            $idArray = array_filter(explode(';', $row["fractionsInSphere"]));
            $uniqueIds = array_unique(array_merge($uniqueIds, $idArray));
        }
        $placeholders = implode(',', array_fill(0, count($uniqueIds), '?'));   
    } elseif ($sphere == "ME" and $sphereid != NULL) {
        $spheresQuery = implode(',', array_filter(explode(';', $sphereid)));
        $query = $DB->prepare("SELECT * FROM spheres WHERE idsphere IN ($spheresQuery) and showLeadersFractionsSphere = 1");
        $query->execute();
        $uniqueIds = [];

        while($row = $query->fetch()) {
            $idArray = array_filter(explode(';', $row["fractionsInSphere"]));
            $uniqueIds = array_unique(array_merge($uniqueIds, $idArray));
        }
        $placeholders = implode(',', array_fill(0, count($uniqueIds), '?'));
    } else {
        $query = $DB->prepare("SELECT * FROM fractions");
        $query->execute();
        $uniqueIds = [];

        while($row = $query->fetch()) {
            $uniqueIds[] = $row["idfrac"];
        }
        $placeholders = implode(',', array_fill(0, count($uniqueIds), '?'));               
    }
    if ($rank == "ALL") {
        $placeholderRank = implode(',', array_fill(0, count($doljnost), '?'));
        $uniqueIds = array_merge(range(9, 12), $uniqueIds);
    } else {
        $placeholderRank = "?";
        array_unshift($uniqueIds, $rank);
    }

    if ($placeholders == "") {?>
        <h5 class="text-center pt-2">Руководители не найдены.</h5>
        <? exit;
    }

    $query = $DB->prepare("SELECT * FROM `leaders` LEFT JOIN users ON iduser = id LEFT JOIN fractions ON vidfrac = idfrac WHERE `active` = '1' AND `serverLeader` = '$server' AND `rank` in ($placeholderRank) AND `vidfrac` in ($placeholders) ORDER BY `vidfrac`, `rank` ASC");
    $query->execute($uniqueIds);
    $nowdate = date("Y-m-d");

    $queryInact = $DB->prepare("SELECT * FROM `inactives` WHERE `status` = '1' AND `lastinactive` >= '$nowdate' AND `firstinactive` <= '$nowdate'");
    $queryInact->execute();
    $inactives = $queryInact->fetchAll();

    $serverInfo = getInfoAboutServer($server);

    $i = 0;
    while ($row = $query->fetch()) {
        $i++;
        if ($i == 1) { ?>
            <table class="table mb-0" id="filterTable">
                <thead>
                    <tr class="new-table-leader-header">
                        <th scope="col" class="text-center">#</th>
                        <th scope="col">Руководитель</th>
                        <th scope="col">Поставлен</th>
                        <th scope="col">Дни</th>
                        <th scope="col">Баллы</th>
                        <th scope="col">Выговоры</th>
                        <th scope="col">Предупреждения</th>
                        <th scope="col">Онлайн</th>
                    </tr>
                </thead>
                <tbody>
        <? }
            $inact = false;
            foreach($inactives as $inv) {
                if ($row["idlead"] == $inv["idlead"]) {
                    $inact = true;
                    break; 
                }
            }
            $leaderid = $row["idlead"];
            $online = getOnlineLeader($leaderid);
        ?>
        <tr class="new-table-leader-block">
            <th valign="middle" scope="row"><?=$i?></th>
            <td valign="middle">
                <div class="d-flex align-items-center">
                    <div class="avatar-in-list me-3">
                        <img src="<?=getAvatar($row["idds"])?>" class="rounded-circle new-table-leader-avatar">
                        <span class="<?=userOnline($row["lastonline"]) ? "online-marker" : "offline-marker"?>"></span>
                    </div>
                    <a class="d-flex flex-column leader-name-in-list" href="/checklead.php?id=<?=$row["idlead"]?>">
                        <div  <?=$inact ? 'class="inactive-user"' : ""?>><?=$row["nickleader"]?></div>
                        <span class="fs-7"><?=$row["rank"] <= 10 ? mb_substr($doljnost[$row["rank"]], 0,3).". " : ""?><?=$row["fullname"]?></span>
                    </a>
                    <?= $row["postreason"] == "ВРИО" ? '<i class="fa-solid fa-clock ms-2" data-bs-toggle="tooltips" data-bs-title="ВРИО руководитель"></i>' : ""?>
                </div>
            </td>                                    
            <td valign="middle"><?=date("d.m.Y", strtotime($row["postdate"]))?></td>
            <td valign="middle"><span <?=daysDifference($row["postdate"], $nowdate) >= $row["dayssrok"] ? "style='color: #60ee60;'" : ""?>><?=daysDifference($row["postdate"], $nowdate)?>/<?=$row["dayssrok"]?></span></td>
            <td valign="middle"><?=$row["balls"]?></td>
            <? 
                if ($row["rank"] == 9) {
                    $maxVigs = ($row["isGos"] ? $serverInfo["ZAM_GOS_MAX_VIGS"] : $serverInfo["ZAM_NEL_MAX_VIGS"]);
                    $maxPreds = ($row["isGos"] ? $serverInfo["ZAM_GOS_MAX_PREDS"] : $serverInfo["ZAM_NEL_MAX_PREDS"]);
                } else {
                    $maxVigs = ($row["isGos"] ? $serverInfo["LEAD_GOS_MAX_VIGS"] : $serverInfo["LEAD_NEL_MAX_VIGS"]);
                    $maxPreds = ($row["isGos"] ? $serverInfo["LEAD_GOS_MAX_PREDS"] : $serverInfo["LEAD_NEL_MAX_PREDS"]);
                }
            ?>
            <td valign="middle"><span <?=$row["vigs"] >= $maxVigs ? "class='text-danger'" : ""?>><?=$row["vigs"]?>/<?=$maxVigs?></span></td>
            <td valign="middle"><?=$row["preds"]?>/<?=$maxPreds?></td>
            <td valign="middle"><?=convertSecondsToTime($online["onlineAll"])?></td>
        </tr>
    <? } 
    if ($i > 0) {?>
            </tbody>
        </table>
    <? } else { ?>
        <h5 class="text-center pt-2">Руководители не найдены.</h5>
    <? } 
?>
<script>
    theads = document.querySelectorAll("#filterTable thead");
    theads.forEach(thead => thead.addEventListener("click", evt => getSort(evt)));

    tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltips"]')
    tooltipList = [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl))
</script>
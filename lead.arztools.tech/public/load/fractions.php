<?php 
    session_start();
    require_once("../assets/assets.php");
    require_once("../assets/functions.php");
    require_once("../../connection.php");

    $auth = authuser();
    if (!$auth["auth"]) {
        header("Location: /");
        exit;
    }

    $user = $auth["user"];
    if (!checkDostup($user, "SHOW_FRACTIONS")) {
        header("Location: /profile.php?id={$user["id"]}");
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
    $frac = (!empty($_GET["n"]) ? str_replace("_", " ",$_GET["n"]) : "");

    $showLeaders = checkDostup($user, "SHOW_LEADER");

    if (!$showLeaders) {
        $leader = getActualLeader($user["id"]); 
        if (!empty($leader)) {
            if ($leader["rank"] >= 11) {
                $showLeaders = true;
            } else {
                $frac = $leader["fractionname"];
            }
        }
    }

    $server = $_SESSION["server"];
    $sphereid = $user["sphereid"];

    $serverInfo = getInfoAboutServer($server);

    if ($sphereid != NULL and !$user["admin"]) {
        $spheresQuery = implode(',', array_filter(explode(';', $sphereid)));
        $query = $DB->prepare("SELECT * FROM spheres WHERE idsphere IN ($spheresQuery)");
        $query->execute();
        $uniqueIds = [];

        while($row = $query->fetch()) {
            $idArray = array_filter(explode(';', $row["fractionsInSphere"]));
            $uniqueIds = array_unique(array_merge($uniqueIds, $idArray));
        }
        $uniqueIds = array_values($uniqueIds);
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
    
    $projectType = $serverInfo["projectType"];

    $query = $DB->prepare("SELECT * FROM fractions WHERE idfrac in ($placeholders) and showInFractionList = 1 and fractions.projectType = $projectType");
    $query->execute($uniqueIds);

    $fracList = [];
    $allfracs = [];
    while ($row = $query->fetch()) {
        $sphere = getSphereOnFraction($row["idfrac"], $server);
        $allfracs[$sphere["namesphere"]][] = ["id" => $row["idfrac"], "name" => $row["fullname"], "sphere" => $sphere["bff"], "name_eng" => $row["fractionname"], "icon" => $sphere["iconSphere"], "color" => $sphere["colorSphere"]];
        $fracList[$row["fractionname"]] = ["id" => $row["idfrac"], "fullname" => $row["fullname"], "isGos" => $row["isGos"]];
    }

    if (!array_key_exists($frac, $fracList)) {
        $info = getInfoAboutFractions($uniqueIds, $server); ?>
        <div class="container">
            <div id="content">
            <? foreach($allfracs as $k => $fracs) { ?>
                <h1 class="text-center my-4"><?=$k?></h1>
                <div class="row">
                    <? foreach($fracs as $v) {?>
                        <div class="col-lg-4 mb-3">
                            <div class="fraction-card" style="border-color: <?=$v["color"]?>;color: <?=$v["color"]?>;" onclick='fractions("<?=str_replace(" ", "_",$v["name_eng"])?>")'>
                                <div class="d-flex align-items-center">
                                    <div class="flex-grow-1">
                                        <div class="d-flex align-items-center mb-1">
                                            <h5 class="fraction-name mb-0"><?=$v["name"]?></h5>
                                        </div>
                                        <p class="text-muted small mb-0">Лидер: <?=!empty($info[$v["id"]]["leader"]) ? $info[$v["id"]]["leader"] : "Отсутствует"?></p>
                                        <p class="text-muted small mb-0">Заместителей: <?=!empty($info[$v["id"]]["zams"]) ? $info[$v["id"]]["zams"] : "0"?></p>
                                    </div>
                                </div>
                                <?= !empty($v["icon"]) ? "<i class='fa-solid {$v["icon"]}'></i>" : '<i class="fa-regular fa-circle-xmark"></i>' ?>
                            </div>
                        </div>
                    <? } ?>
                </div>
            <?}?>
            </div>
        </div>
    <? } else { 
        
        $nowdate = date("Y-m-d");
        $lastdate = date("Y-m-d", strtotime("-7 days"));

        $idfrac = $fracList[$frac]["id"];

        $queryLeader = $DB->prepare("SELECT * FROM leaders LEFT JOIN users ON iduser = id LEFT JOIN fractions ON vidfrac = idfrac  WHERE serverLeader = ? AND `active` = '1' AND `rank` = '10' AND `vidfrac` = ?");
        $queryLeader->execute([$server, $idfrac]);

        $leader = $queryLeader->fetch();

        $queryDeputy = $DB->prepare("SELECT * FROM leaders LEFT JOIN users ON iduser = id LEFT JOIN fractions ON vidfrac = idfrac  WHERE serverLeader = ? AND `active` = '1' AND `rank` = '9' AND `vidfrac` = ?");
        $queryDeputy->execute([$server, $idfrac]);

        $date1 = date("Y-m-d", strtotime("-7 days"));
        $date2 = date("Y-m-d");

        $stats = fractionCount($idfrac, $server, $date1, $date2);

        $statCount = $stats["invitesAll"] + $stats["ranksAll"] + $stats["uvalsAll"];
        $statCount = ($statCount == 0 ? 1 : $statCount);

        $queryLogs = $DB->prepare("SELECT * FROM `financelogs` WHERE `idServer` = ? AND `idfrac` = ? ORDER BY `datelog` DESC LIMIT 50");
        $queryLogs->execute([$server, $idfrac]);
        $financeLogs = $queryLogs->fetchAll();
        
        $maxFinance = count($financeLogs);

        $queryLogs = $DB->prepare("SELECT * FROM `logspanel` LEFT JOIN `leaders` ON leaders.idlead = logspanel.idlead  WHERE `type` = '2' AND `serverLeader` = ? AND `vidfrac` = ? ORDER BY `date` DESC LIMIT 100");
        $queryLogs->execute([$server, $idfrac]);
        $orgLogs = $queryLogs->fetchAll();
        
        $maxOrg = count($orgLogs);

        $maxVigs = ($fracList[$frac]["isGos"] ? $serverInfo["LEAD_GOS_MAX_VIGS"] : $serverInfo["LEAD_NEL_MAX_VIGS"]);
        $maxPreds = ($fracList[$frac]["isGos"] ? $serverInfo["LEAD_GOS_MAX_PREDS"] : $serverInfo["LEAD_NEL_MAX_PREDS"]);
    ?>

    <h1 class="mb-0 text-center text-muted"><?=$fracList[$frac]["fullname"]?></h1>
    <div class="container py-5">
        <div class="row d-flex">
            <? if ($showLeaders) { ?>
            <div class="mb-2">
                <a onclick="fractions()" class="button-arrow-back"><i class="fa-solid fa-arrow-left"></i>Вернуться назад</a>
            </div>
            <? } ?>
            <div class="col-lg-6 flex-grow-1 mb-3">
                <div class="new-leader-leader-card h-100 p-4 pb-1 position-relative">
                    <? if (!empty($leader)) { ?>
                        <div class="d-flex align-items-center flex-wrap justify-content-between" style="overflow-x:hidden;">
                            <div class="d-flex align-items-center mb-3 fraction-member-box">
                                <img src="<?=getAvatar($leader["idds"])?>" class="avatar-lg rounded-circle me-3" alt="Аватар">
                                <div class="flex-grow-1">
                                    <a href="/checklead.php?id=<?=$leader["idlead"]?>" class="mb-0 fs-3"><?=$leader["nickleader"]?></a>
                                    <p class="text-muted mb-0">Лидер</p>
                                </div>
                            </div>
                            <div class="d-flex gap-2 flex-wrap"></span>
                                <div class="stat-badge py-1 px-2 rounded" data-bs-toggle='tooltips' data-bs-title="Дни срока"><span <?=daysDifference($leader["postdate"], $nowdate) >= $leader["dayssrok"] ? "style='color: #60ee60;'" : ""?>><?=daysDifference($leader["postdate"], $nowdate)?>/<?=$leader["dayssrok"]?></span></div>
                                <div class="stat-badge py-1 px-2 rounded" data-bs-toggle='tooltips' data-bs-title="Выговоры"><span <?=$leader["vigs"] >= $maxVigs ? "class='text-danger'" : ""?>><?=$leader["vigs"]?>/<?=$maxVigs?></span></div>
                                <div class="stat-badge py-1 px-2 rounded" data-bs-toggle='tooltips' data-bs-title="Предупреждения"><?=$leader["preds"]?>/<?=$maxPreds?></div>
                                <div class="stat-badge py-1 px-2 rounded" data-bs-toggle='tooltips' data-bs-title="Баллы"><?=$leader["balls"]?></div>
                                <div class="stat-badge py-1 px-2 rounded" data-bs-toggle='tooltips' data-bs-title="Онлайн за 7 дней"><?=convertSecondsToTime(getOnlineLeader($leader["idlead"])["onlineAll"])?></div>
                            </div>
                        </div>
                    <?} else {?>
                        <h4 class="text-center m-0">Лидер Отсутствует</h4>
                    <?}?>
                    <hr>

                    <div class="row">
                        <? $zams = false;

                        $maxVigs = ($fracList[$frac]["isGos"] ? $serverInfo["ZAM_GOS_MAX_VIGS"] : $serverInfo["ZAM_NEL_MAX_VIGS"]);
                        $maxPreds = ($fracList[$frac]["isGos"] ? $serverInfo["ZAM_GOS_MAX_PREDS"] : $serverInfo["ZAM_NEL_MAX_PREDS"]);

                        while($row = $queryDeputy->fetch()) {
                            $zams = true;?>
                        <div class="col-md-6">
                            <div class="d-flex justify-content-center mb-3 flex-column" style="overflow-x:hidden;">
                                <div class="d-flex align-items-center mb-2 fraction-member-box">
                                    <img src="<?=getAvatar($row["idds"])?>" class="avatar-md rounded-circle me-3" alt="Аватар">
                                    <div class="flex-grow-1">
                                        <a href="/checklead.php?id=<?=$row["idlead"]?>" class="mb-0 fs-5"><?=$row["nickleader"]?></a>
                                        <p class="text-muted mb-0">Заместитель</p>
                                    </div>
                                </div>
                                <div class="d-flex gap-2 flex-wrap">
                                    <div class="stat-badge py-1 px-2 rounded" data-bs-toggle='tooltips' data-bs-title="Дни срока"><span <?=daysDifference($row["postdate"], $nowdate) >= $row["dayssrok"] ? "style='color: #60ee60;'" : ""?>><?=daysDifference($row["postdate"], $nowdate)?>/<?=$row["dayssrok"]?></span></div>
                                    <div class="stat-badge py-1 px-2 rounded" data-bs-toggle='tooltips' data-bs-title="Выговоры"><span <?=$row["vigs"] >= $maxVigs ? "class='text-danger'" : ""?>><?=$row["vigs"]?>/<?=$maxVigs?></span></div>
                                    <div class="stat-badge py-1 px-2 rounded" data-bs-toggle='tooltips' data-bs-title="Предупреждения"><?=$row["preds"]?>/<?=$maxPreds?></div>
                                    <div class="stat-badge py-1 px-2 rounded" data-bs-toggle='tooltips' data-bs-title="Баллы"><?=$row["balls"]?></div>
                                    <div class="stat-badge py-1 px-2 rounded" data-bs-toggle='tooltips' data-bs-title="Онлайн за 7 дней"><?=convertSecondsToTime(getOnlineLeader($row["idlead"])["onlineAll"])?></div>
                                </div>
                            </div>
                        </div>
                        <? } 
                        if (!$zams){?>
                            <div class="profile-empty py-1">
                                <img src="/img/oc-error.svg">
                                <p>Заместители отсутствуют</p>
                            </div>
                        <?}?>
                    </div>
                </div>
            </div>
            <div class="col-lg-1 flex-grow-1 d-flex align-items-center mb-3">
                <div class="new-leader-leader-card p-3 h-100 d-flex flex-column justify-content-center w-100">
                    <div class="text-center">
                        <h5 class="m-0">
                            <i class="fa-solid fa-chart-bar"></i>
                            <span>Статистика за неделю</span>
                        </h5>
                        <span style="color: gray; font-size: small;" class="mb-2"><?= date("d.m.y", strtotime($date1)) ?> - <?= date("d.m.y", strtotime($date2)) ?></span>
                        <div class="mb-3">
                            <label class="text-muted"><i class="fa-solid fa-user-check me-2"></i>Принято за неделю</label>
                            <div class="d-flex align-items-center gap-2 justify-content-center">
                                <div class="progress" style="width: 70%;">
                                    <div class="progress-bar" style="width: <?= $stats["invitesAll"] / $statCount * 100?>%"></div>
                                </div>
                                <span><?= $stats["invitesAll"]?></span>
                            </div>
                        </div>
                        <div class="mb-3">
                            <label class="text-muted"><i class="fa-solid fa-user-xmark me-2"></i>Уволено за неделю</label>
                            <div class="d-flex align-items-center gap-2 justify-content-center">
                                <div class="progress" style="width: 70%;">
                                    <div class="progress-bar" style="width: <?= $stats["uvalsAll"] / $statCount * 100?>%"></div>
                                </div>
                                <span><?= $stats["uvalsAll"] ?></span>
                            </div>
                        </div>
                        <div class="mb-3">
                            <label class="text-muted"><i class="fa-solid fa-circle-up me-2"></i>Повышено за неделю</label>
                            <div class="d-flex align-items-center gap-2 justify-content-center">
                                <div class="progress" style="width: 70%;">
                                    <div class="progress-bar" style="width: <?= $stats["ranksAll"] / $statCount * 100?>%"></div>
                                </div>
                                <span><?= $stats["ranksAll"] ?></span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <ul class="nav nav-tabs mb-4 new-leader-nav-tabs">
            <li class="nav-item"><a class="nav-link active" data-bs-toggle="tab" href="#kazna">Изменения казны (<?=$maxFinance?>)</a></li>
            <li class="nav-item"><a class="nav-link" data-bs-toggle="tab" href="#actions">Действия в организации (<?=$maxOrg?>)</a></li>
        </ul>
        <div class="tab-content">
            <div class="tab-pane fade show active" id="kazna">
                <div class="new-leader-leader-card p-4 mb-4">
                    <? if (!empty($financeLogs)) { ?>
                        <div class="position-relative search-in-accord">
                            <input type="text" class="form-control" placeholder="Поиск логов...">
                        </div>
                        <div>
                        <? foreach ($financeLogs as $k => $v) { ?>
                            <div class="new-leader-log-item">
                                <div class="d-flex justify-content-between">
                                    <span><? switch($v["operation"]) {
                                        case "ADD":
                                            echo "<i class='fa-solid fa-plus text-success'></i> Пополнение: ".numberFormat($v["count"])."$";
                                            break;
                                        case "REMOVE":
                                            echo "<i class='fa-solid fa-minus text-danger'></i> Снятие: ".numberFormat($v["count"])."$";
                                            break;
                                        default:
                                            echo "Дествие неотформатировано: {$v["operation"]}";
                                            break;
                                    }?></span>
                                    <i class="fa-solid fa-copy copyLogs copyMoney"></i>
                                </div>
                                <div class="text-muted small"><?= $v["nick"]?> • <?=date("d.m.Y H:i:s", strtotime($v["datelog"]))?> • Остаток: <?=numberFormat($v["countall"])?>$</div>
                            </div>
                        <? } ?>
                        </div>
                    <? } else { ?>
                        <div class="profile-empty py-4">
                            <img src="/img/oc-error.svg">
                            <p>Пусто...</p>
                        </div>
                    <? } ?> 
                </div>
            </div>
            <div class="tab-pane fade" id="actions">
                <div class="new-leader-leader-card p-4">
                    <? if (!empty($orgLogs)) { ?>
                        <div class="position-relative search-in-accord">
                            <input type="text" class="form-control" placeholder="Поиск логов...">
                        </div>
                        <div>
                        <? foreach ($orgLogs as $k => $v) { ?>
                            <div class="new-leader-log-item">
                                <div class="d-flex justify-content-between">
                                    <span><?=$v["text"]?></span>
                                    <i class="fa-solid fa-copy copyLogs copyRank"></i>
                                </div>
                                <div class="text-muted small"><?= $maxOrg - $k ?> | <?=date("d.m.Y H:i:s", strtotime($v["date"]))?></div>
                            </div>
                        <? } ?>
                        </div>
                    <? } else { ?>
                        <div class="profile-empty py-4">
                            <img src="/img/oc-error.svg">
                            <p>Пусто...</p>
                        </div>
                    <? } ?> 
                </div>
            </div>
        </div>
    </div>
    <script>
        tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltips"]')
        tooltipList = [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl))

        theads = document.querySelectorAll("#filterTable thead");
        theads.forEach(thead => thead.addEventListener("click", evt => getSort(evt)));

        $('.search-in-accord input').on('input', function() {
            let filter = $(this).val().toLowerCase();
            let ul = $(this).closest('.search-in-accord').next('div');
            let li = ul.find('.new-leader-log-item');
            let visibleCount = 0;

            li.each(function() {
                let text = $(this).text().toLowerCase(); 
                $(this).toggle(text.indexOf(filter) > -1); 
                if (text.indexOf(filter) > -1) { 
                    visibleCount++;
                }
            });
            ul.find('.leader-empty-search:contains("Ничего не найдено")').remove();
            if (visibleCount === 0) {
                ul.append('<p class="leader-empty-search text-center mt-3 mb-0">Ничего не найдено</p>');
            }
        });
        $('.copyMoney').click(function() {
            let logItem = $(this).closest('.new-leader-log-item');
            let dateTimeText = logItem.find('.text-muted.small').text().split(' • ')[1];
            let userName = logItem.find('.text-muted.small').text().split(' • ')[0];
            let contentText = logItem.find('span').text().trim();
            let balanceText = logItem.find('.text-muted.small').text().split(' • ')[2];

            console.log(dateTimeText);
            
            let actionText;
            if (contentText.includes('Снятие:')) {
                let amountText = contentText.match(/Снятие: (.+)/)[1];
                actionText = `снял с фракции ${amountText}`;
            } else if (contentText.includes('Пополнение:')) {
                let amountText = contentText.match(/Пополнение: (.+)/)[1];
                actionText = `пополнил фракцию на ${amountText}`;
            }

            let formattedText = `${dateTimeText} ${userName} ${actionText} (${balanceText})`;

            navigator.clipboard.writeText(formattedText).then(function() {
                round_success_noti(`Лог успешно скопирован в буфер обмена!`);
            }, function(err) {            
                round_error_noti(`Ошибка при копировании текста: ${err}`);
            });
        });
        $('.copyRank').click(function() {
            let dateTimeText = $(this).closest('.new-leader-log-item').find('.text-muted.small').text().split(' | ')[1];
            let contentText = $(this).closest('.new-leader-log-item').find('span').text().trim();
            
            navigator.clipboard.writeText(dateTimeText + '   ' + contentText).then(function() {
                round_success_noti(`Лог успешно скопирован в буфер обмена!`);
            }, function(err) {            
                round_error_noti(`Ошибка при копировании текста: ${err}`);
            });
        });

    </script>
    <? }
?>
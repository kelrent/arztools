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

    $canShowLeader = checkDostup($user, "SHOW_LEADER");
    $itsLeader = checkDostup($user, "ITS_LEADER");
    if (!$itsLeader and !$canShowLeader) {
        exit;
    }

    if (empty($_GET["id"])) {
        header("Location: /profile.php?id={$user["id"]}");
        exit;
    }

    $leaderid = $_GET["id"];

    $querryLead = $DB->prepare("SELECT * FROM `leaders` LEFT JOIN users ON iduser = id LEFT JOIN fractions ON vidfrac = idfrac WHERE `idlead` = ?");
    $querryLead->execute([$leaderid]);
    $leader = $querryLead->fetch();

    if (!empty($leader["idds"])) {
        downloadAvatar($leader["idds"]);
    }

    $nowdate = date("Y-m-d");
    if (empty($leader)) { ?>
        <div class="position-absolute top-50 start-50 translate-middle text-center">
            <h2>Ошибка при загрузке профиля лидера! Указан неверный ID.</h2>
            <a href="/leaders.php" class="btn main-btn">Вернуться назад</a>
        </div>
        <? exit;
    }

    // Проверка на возможность просмотреть 9-10 профиля своего 9-10
    if ($itsLeader) { 
        if ($leader["iduser"] != $user["id"] and !$canShowLeader) {
            $userLeader = getActualLeader($user["id"]);
            if (!($userLeader["vidfrac"] == $leader["vidfrac"] and $userLeader["serverLeader"] == $leader["serverLeader"])) { ?>
                <div class="position-absolute top-50 start-50 translate-middle text-center">
                    <h2>Недостаточно доступа!</h2>
                    <a href="/profile.php" class="btn main-btn">Вернуться назад</a>
                </div>
                <? exit;
            }
        }
    }

    $daysSrok = daysDifference($leader["postdate"], !empty($leader["lastdate"]) ? $leader["lastdate"] : $nowdate);
    // выборка последнего неактива
    $queryInactive = $DB->prepare("SELECT * FROM `inactives` WHERE `status` = '1' and `idlead` = ? ORDER BY `lastinactive` DESC LIMIT 1");
    $queryInactive->execute([$leaderid]);
    $inactive = $queryInactive->fetch();

    // Проверка доступности
    $inMyZone = (checkDostupFraction($user["spheres"], $leader["vidfrac"], $user["admin"]) and $_SESSION["server"] == $leader["serverLeader"]);
    $canChange = (checkDostup($user, "CHANGE_LEADER") and $inMyZone);
    $canRemove = (checkDostup($user, "REMOVE_LEADER") and $inMyZone);

    // Расчет онлайна
    $date1 = ($leader["active"] ? date("Y-m-d", strtotime("-6 days")) : date("Y-m-d", strtotime("-6 days", strtotime($leader["lastdate"]))));
    $date2 = ($leader["active"] ? date("Y-m-d") : $leader["lastdate"]);

    $online = getOnlineLeader($leader["idlead"], $date2,$date1);
    $onlineDays = count($online['date']);

    // КПД
    $queryActive = $DB->prepare("SELECT COUNT(*) FROM logspanel WHERE `idlead` = ? AND `type` = '2'");
    $queryActive->execute([$leaderid]);
    $countLogs = $queryActive->fetchColumn();
    $kpd = round($countLogs / ($daysSrok+1), 2);

    // Статистика
    $stats = statsCount($leader["serverLeader"], $leader["vidfrac"], $leader["nickleader"], $date1, $date2);

    $statsWeak = loadLeadersWeakActive($leader["idlead"], $date1, $date2);

    $serverInfo = getInfoAboutServer($leader["serverLeader"]);
    if ($leader["rank"] == 9) {
        $maxVigs = ($leader["isGos"] ? $serverInfo["ZAM_GOS_MAX_VIGS"] : $serverInfo["ZAM_NEL_MAX_VIGS"]);
        $maxPreds = ($leader["isGos"] ? $serverInfo["ZAM_GOS_MAX_PREDS"] : $serverInfo["ZAM_NEL_MAX_PREDS"]);
    } else {
        $maxVigs = ($leader["isGos"] ? $serverInfo["LEAD_GOS_MAX_VIGS"] : $serverInfo["LEAD_NEL_MAX_VIGS"]);
        $maxPreds = ($leader["isGos"] ? $serverInfo["LEAD_GOS_MAX_PREDS"] : $serverInfo["LEAD_NEL_MAX_PREDS"]);
    }
?>
<div class="container py-5">
    <div class="row d-flex">
        <div class="mb-2">
            <a href="/leaders.php" class="button-arrow-back"><i class="fa-solid fa-arrow-left"></i>Вернуться назад</a>
        </div>
        <div class="col-lg-4 flex-grow-1 mb-4">
            <div class="new-leader-leader-card p-3 text-center mb-4 h-100 new-leader-vertical-center position-relative">
                <? if ($canChange or $canRemove) { ?>
                    <div class="position-absolute top-0 end-0 mt-3 me-3">
                        <div class="dropdown">
                            <i class="fa-solid fa-gear fs-4 text-accent gear-leader" data-bs-toggle="dropdown" aria-expanded="false"></i>
                            <ul class="dropdown-menu dropdown-menu-end">
                                <? if ($canChange) { ?>
                                    <li><a class="dropdown-item" data-bs-toggle="modal" data-bs-target="#getIpLeader"><i class="fa-solid fa-info me-2"></i>Посмотреть IP</a></li>
                                    <? if ($leader["active"]) { ?>
                                        <li><a class="dropdown-item" data-bs-toggle="modal" data-bs-target="#changeLeaderProfile"><i class="fa-regular fa-pen-to-square me-2"></i>Изменить данные</a></li>
                                        <? if (!empty($inactive) and $inactive["lastinactive"] > $nowdate and $inactive["firstinactive"] <= $nowdate) { ?>
                                            <li><a class="dropdown-item" data-bs-toggle="modal" data-bs-target="#neaktiv"><i class="fa-solid fa-circle-play me-2"></i>Снять неактив</a></li>
                                        <? } elseif (empty($inactive) or ($inactive["lastinactive"] <= $nowdate)) { ?>
                                            <li><a class="dropdown-item" data-bs-toggle="modal" data-bs-target="#addneaktiv"><i class="fa-solid fa-circle-pause me-2"></i>Добавить неактив</a></li>
                                        <? } 
                                    }
                                }
                                if ($canRemove and $leader["active"]) {
                                    if ($leader["rank"] >= 10) {?>
                                        <li><a class="dropdown-item" data-bs-toggle="modal" data-bs-target="#nextSrok"><i class="fa-solid fa-user-shield me-2"></i>Следующий срок</a></li>
                                    <? } ?>
                                    <li><a class="dropdown-item" data-bs-toggle="modal" data-bs-target="#snat"><i class="fa-solid fa-user-xmark me-2"></i>Снять</a></li>
                                    <li><a class="dropdown-item" data-bs-toggle="modal" data-bs-target="#leaderup"><i class="fa-solid fa-right-left me-2"></i>Перевести</a></li>
                                <? } ?>
                            </ul>
                        </div>
                    </div>
                <? } ?>
                <img src="<?=getAvatar($leader["idds"])?>" class="new-leader-avatar-lg mb-3 mx-auto" alt="Аватар">
                <div class="d-flex align-items-center justify-content-center"><a href="/profile.php?id=<?=$leader["id"]?>" class="mb-1 fs-3 new-leader-nick"><?=$leader["nickleader"]?></a><? if (!empty($leader["about"]) and $user["id"] <> $leader["iduser"]) {?><i class="fa-solid fa-circle-question ms-3" data-bs-toggle='tooltips' data-bs-html="true" data-bs-title="<span class='text-center'>Примечание:</span><br><?=preg_replace("/\r|\n/", '<br>', htmlspecialchars($leader["about"]))?>"></i><?}?></div>
                <?= (!empty($inactive) and $inactive["lastinactive"] > $nowdate and $inactive["firstinactive"] <= $nowdate and $leader["active"]) ? '<p class="inactive-user mb-0">В неактиве до ' . date("d.m.y", strtotime($inactive["lastinactive"])) . '</p>' : "" ?>
                <?= $leader["rank"] <= 10 ? '<p class="text-muted mb-0 mt-1">'.$doljnost[$leader["rank"]].'</p>' : "" ?>
                <p class="text-muted mb-3"><?=$leader["fullname"]?></p>
                <div class="d-flex justify-content-center gap-2 mb-2">
                    <div class="new-leader-stat-badge">
                        <div class="text-accent"><?=$leader["balls"]?></div>
                        <small>Баллы</small>
                    </div>
                    <div class="new-leader-stat-badge" data-bs-toggle='tooltips' data-bs-title="Поставлен <?=date("d.m.Y", strtotime($leader["postdate"]))?>">
                        <div class="text-accent"><span <?=$daysSrok >= $leader["dayssrok"] ? "style='color: #60ee60;'" : ""?>><?=$daysSrok?>/<?=$leader["dayssrok"]?></span></div>
                        
                        <small>Дни</small>
                    </div>
                </div>
            </div>
        </div>

        <div class="col-lg-8 flex-grow-1 mb-4">
            <div class="new-leader-leader-card p-3 h-100">
                <div class="row">
                    <h5><i class="fa-regular fa-circle-info me-2"></i>Общая информация</h5>
                    <div class="col-md-6 mb-3">
                        <label class="text-muted ms-1">Онлайн за <?=$onlineDays?> <?=getDayForm($onlineDays)?></label>
                        <div class="new-leader-stat-badge d-flex align-items-center gap-2">
                            <span><?= convertSecondsToTime($online["onlineAll"]) ?> <?= $onlineDays > 0 ? "(~".round($online["onlineAll"] / $onlineDays / 3600, 1)." ч/д)" : "" ?></span>
                            <? if ($onlineDays > 0) { ?>
                                <i class="fa-solid fa-table new-leader-time-details-icon d-flex" data-bs-toggle='tooltips' data-bs-title="Статистика по дням"><span style="width:20px;height:20px;position:absolute" data-bs-toggle="modal" data-bs-target="#stat-weak"></span></i>
                            <? } 
                            if ($canShowLeader and $leader["active"]) { ?>
                                <i class="fa-solid fa-mug-saucer new-leader-time-details-icon d-flex" data-bs-toggle='tooltips' data-bs-title="Выдать освобождение от нормы на сегодня"><span style="width:20px;height:20px;position:absolute" data-bs-toggle="modal" data-bs-target="#addfreeday"></span></i>
                            <? } ?>
                        </div>
                    </div>
                    <div class="col-md-6 mb-3" data-bs-toggle='tooltips' data-bs-title="КПД по количеству действий и количеству дней на должности">
                        <label class="text-muted ms-1">КПД</label>
                        <div class="new-leader-stat-badge"><?= $kpd?></div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="text-muted ms-1">Выговоры</label>
                        <div class="new-leader-stat-badge"><span <?=$leader["vigs"] >= $maxVigs ? "class='text-danger'" : ""?>><?=$leader["vigs"]?>/<?=$maxVigs?></span></div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="text-muted ms-1">Предупреждения</label>
                        <div class="new-leader-stat-badge"><?=$leader["preds"]?>/<?=$maxPreds?><?=$leader["defends"] > 0 ? " <span data-bs-toggle='tooltips' data-bs-title='Защита от предупреждений'>({$leader["defends"]})</span>" : ""?></div>
                    </div>
                    <h5 class="mt-2">
                        <i class="fa-solid fa-chart-line me-2"></i>
                        <span>Статистика за неделю</span>
                        <span style="color: gray; margin-left: 4px;font-size: small;"><?= date("d.m.y", strtotime($date1)) ?> - <?= date("d.m.y", strtotime($date2)) ?></span>
                    </h5>
                    <div class="col-md-6 mb-3">
                        <label class="text-muted"><i class="fa-solid fa-user-plus me-2"></i>Принято за неделю</label>
                        <div class="d-flex align-items-center gap-2">
                            <div class="progress flex-grow-1">
                                <div class="progress-bar" style="width: <?= $stats["invitesProc"] ?>%"></div>
                            </div>
                            <span><?= $stats["invites"] ?>/<?= $stats["invitesAll"] ?> (<?= $stats["invitesProc"] ?>%)</span>
                        </div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="text-muted"><i class="fa-solid fa-user-xmark me-2"></i>Уволено за неделю</label>
                        <div class="d-flex align-items-center gap-2">
                            <div class="progress flex-grow-1">
                                <div class="progress-bar" style="width: <?= $stats["uvalsProc"] ?>%"></div>
                            </div>
                            <span><?= $stats["uvals"] ?>/<?= $stats["uvalsAll"] ?> (<?= $stats["uvalsProc"] ?>%)</span>
                        </div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="text-muted"><i class="fa-solid fa-circle-up me-2"></i>Повышено за неделю</label>
                        <div class="d-flex align-items-center gap-2">
                            <div class="progress flex-grow-1">
                                <div class="progress-bar" style="width: <?= $stats["ranksProc"] ?>%"></div>
                            </div>
                            <span><?= $stats["ranks"] ?>/<?= $stats["ranksAll"] ?> (<?= $stats["ranksProc"] ?>%)</span>
                        </div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="text-muted"><i class="fa-solid fa-clock-rotate-left me-2"></i>Онлайн за неделю</label>
                        <div class="d-flex align-items-center gap-2">
                            <div class="progress flex-grow-1">
                                <div class="progress-bar" style="width: <?= $stats["onlineProc"] ?>%"></div>
                            </div>
                            <span><?= $stats["online"] ?>/<?= $stats["onlineSred"] ?></span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <ul class="nav nav-tabs mb-4 new-leader-nav-tabs" role="tablist">
        <?
            // Логи изменения руководителя
            $showLogLeader = (checkDostup($user, "ITS_ADMIN") ? 2 : 0); // Проверка на админа, показ логов которые не может видеть руководитель, `2` как заглушка
            $queryLogs = $DB->prepare("SELECT * FROM leaderlogs WHERE idLeader  = ? AND showLogLeader <> ? ORDER BY datetimeChange DESC");
            $queryLogs->execute([$leaderid, $showLogLeader]);
            $changeLogs = $queryLogs->fetchAll();
            $maxChangeLogs = count($changeLogs);

            $queryLogs = $DB->prepare("SELECT * FROM logspanel WHERE `idlead` = ? AND `type` = '2' ORDER BY date DESC");
            $queryLogs->execute([$leaderid]);
            $orgLogs = $queryLogs->fetchAll();
            $maxOrgLogs = count($orgLogs);

            $queryLogs = $DB->prepare("SELECT * FROM logspanel WHERE `idlead` = ? AND `type` = '3' ORDER BY date DESC");
            $queryLogs->execute([$leaderid]);
            $moneyLogs = $queryLogs->fetchAll();
            $maxMoneyLogs = count($moneyLogs);  
            
            if ($canShowLeader) {
                $queryLogs = $DB->prepare("SELECT * FROM logspanel WHERE `idlead` = ? AND `type` = '1' ORDER BY date DESC");
                $queryLogs->execute([$leaderid]);
                $admLogs = $queryLogs->fetchAll();
                $maxAdmLogs = count($admLogs);

                $queryLogs = $DB->prepare("SELECT * FROM logspanel WHERE `idlead` = ? AND `type` = '5' ORDER BY date DESC");
                $queryLogs->execute([$leaderid]);
                $loginLogs = $queryLogs->fetchAll();
                $maxLoginLogs = count($loginLogs);
            }
        ?>
        <li class="nav-item" role="presentation"><a class="nav-link active" data-bs-toggle="tab" href="#changeLeader" aria-selected="true" role="tab">Изменения руководителя (<?=$maxChangeLogs?>)</a></li>
        <li class="nav-item" role="presentation"><a class="nav-link" data-bs-toggle="tab" href="#orgLogs" aria-selected="false" tabindex="-1" role="tab">Организация (<?=$maxOrgLogs?>)</a></li>
        <li class="nav-item" role="presentation"><a class="nav-link" data-bs-toggle="tab" href="#moneyLogs" aria-selected="false" tabindex="-1" role="tab">Казна (<?=$maxMoneyLogs?>)</a></li>
        <? if ($canShowLeader) { ?>
            <li class="nav-item" role="presentation"><a class="nav-link" data-bs-toggle="tab" href="#admLogs" aria-selected="false" tabindex="-1" role="tab">Администрация (<?=$maxAdmLogs?>)</a></li>
            <li class="nav-item" role="presentation"><a class="nav-link" data-bs-toggle="tab" href="#loginLogs" aria-selected="false" tabindex="-1" role="tab">Входы/выходы (<?=$maxLoginLogs?>)</a></li>
            <? if ($canChange) { ?>
                <li class="nav-item" role="presentation"><a class="nav-link" data-bs-toggle="tab" href="#management" aria-selected="false" tabindex="-1" role="tab">Управление</a></li>
            <? } 
        } ?>
    </ul>

    <div class="tab-content">
        <div class="tab-pane fade show active" id="changeLeader" role="tabpanel">
            <div class="new-leader-leader-card p-4 mb-4">
                <? if (!empty($changeLogs)) { ?>
                    <div class="position-relative search-in-accord">
                        <input type="text" class="form-control" placeholder="Поиск изменений...">
                    </div>
                    <div>
                    <? foreach ($changeLogs as $k => $v) { ?>
                        <div class="new-leader-log-item<?= !$v["showLogLeader"] ? " not-show-leader" : ""?>">
                            <div class="d-flex justify-content-between">
                                <span>
                                <?
                                    $toolsAdmin = ($v["whoChangeLeaderAdmin"] ? "[Разработчик]" : "");
                                    switch ($v["typeLog"]) {
                                        case ("ADD_LEADER"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} назначил на должность {$v["newValue"]}"; break;
                                        case ("UP_LEADER_ADD"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} повысил на должность {$v["newValue"]} [Прошлая должность: {$v["oldValue"]}]"; break;
                                        case ("UP_LEADER_REMOVE"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} повысил на должность {$v["newValue"]} по причине {$v["reason"]}"; break;
                                        case ("ACCEPT_INACTIVE"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} установил неактиву значение {$v["valueChange"]} [Причина неактива: {$v["reason"]} | Срок с {$v["oldValue"]} по {$v["newValue"]}]"; break;
                                        case ("ADD_INACTIVE"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} установил неактив [Причина неактива: {$v["reason"]} | Срок с {$v["oldValue"]} по {$v["newValue"]}]"; break;
                                        case ("REMOVE_INACTIVE"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} досрочно завершил неактив по причине {$v["reason"]}"; break;
                                        case ("GET_IP"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} посмотрел IP Адрес"; break;
                                        case ("SEND_INACTIVE"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} отправил заявку на неактив [Причина неактива: {$v["reason"]} | Срок с {$v["oldValue"]} по {$v["newValue"]}]"; break;
                                        case ("REMOVE_LEADER"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} снял с должности {$v["newValue"]} по причине: {$v["reason"]}"; break;
                                        case ("UPDATE_LEADER_POSTREASON"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил причину постановления [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                                        case ("UPDATE_LEADER_POSTDATE"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил дату постановления [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                                        case ("UPDATE_LEADER_IDACCOUNT"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил ID аккаунта [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                                        case ("UPDATE_LEADER_NICK"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил ник лидера [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                                        case ("CHANGE_BALLS"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил баллы на {$v["valueChange"]} по причине {$v["reason"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                                        case ("CHANGE_DAYS"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил дни срока на {$v["valueChange"]} по причине {$v["reason"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                                        case ("CHANGE_VIGS"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил выговоры на {$v["valueChange"]} по причине {$v["reason"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                                        case ("CHANGE_PREDS"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил предупреждения на {$v["valueChange"]} по причине {$v["reason"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]";break;
                                        case ("CHANGE_ABOUT"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил примечание"; break;
                                        case ("CHANGE_DEFS"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил защиту от предупреждений на {$v["valueChange"]} по причине {$v["reason"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                                        case ("NEXT_LEADER"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} выдал следующий срок руководителя"; break;
                                        case ("ADD_FREE_DAY"):
                                            echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} выдал освобождение от нормы на {$v["valueChange"]} по причине {$v["reason"]}"; break;
                                        default:
                                            echo "Действие неотформатировано: {$v["typeLog"]}"; break;
                                    } 
                                ?>
                                </span>
                                <i class="fa-solid fa-copy copyLogs"></i>
                            </div>
                            <div class="text-muted small"><?= $maxChangeLogs - $k ?> | <?=date("d.m.Y H:i:s", strtotime($v["datetimeChange"]))?></div>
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
        <div class="tab-pane fade" id="orgLogs" role="tabpanel">
            <div class="new-leader-leader-card p-4 mb-4">
                <? if (!empty($orgLogs)) { ?>
                    <div class="position-relative search-in-accord">
                        <input type="text" class="form-control" placeholder="Поиск логов...">
                    </div>
                    <div>
                    <? foreach ($orgLogs as $k => $v) { ?>
                        <div class="new-leader-log-item">
                            <div class="d-flex justify-content-between">
                                <span><?=$v["text"]?></span>
                                <i class="fa-solid fa-copy copyLogs"></i>
                            </div>
                            <div class="text-muted small"><?= $maxOrgLogs - $k ?> | <?=date("d.m.Y H:i:s", strtotime($v["date"]))?></div>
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
        <div class="tab-pane fade" id="moneyLogs" role="tabpanel">
            <div class="new-leader-leader-card p-4 mb-4">
                <? if (!empty($moneyLogs)) { ?>
                    <div class="position-relative search-in-accord">
                        <input type="text" class="form-control" placeholder="Поиск логов...">
                    </div>
                    <? foreach ($moneyLogs as $k => $v) { ?>
                        <div class="new-leader-log-item">
                            <div class="d-flex justify-content-between">
                                <span><?=$v["text"]?></span>
                                <i class="fa-solid fa-copy copyLogs"></i>
                            </div>
                            <div class="text-muted small"><?= $maxMoneyLogs - $k ?> | <?=date("d.m.Y H:i:s", strtotime($v["date"]))?></div>
                        </div>
                    <? } ?>
                <? } else { ?>
                    <div class="profile-empty py-4">
                        <img src="/img/oc-error.svg">
                        <p>Пусто...</p>
                    </div>
                <? } ?> 
            </div>
        </div>
        <? if ($canShowLeader) { ?>
        <div class="tab-pane fade" id="admLogs" role="tabpanel">
            <div class="new-leader-leader-card p-4 mb-4">
                <? if (!empty($admLogs)) { ?>
                    <div class="position-relative search-in-accord">
                        <input type="text" class="form-control" placeholder="Поиск логов...">
                    </div>
                    <div>
                    <? foreach ($admLogs as $k => $v) { ?>
                        <div class="new-leader-log-item">
                            <div class="d-flex justify-content-between">
                                <span><?=$v["text"]?></span>
                                <i class="fa-solid fa-copy copyLogs"></i>
                            </div>
                            <div class="text-muted small"><?= $maxAdmLogs - $k ?> | <?=date("d.m.Y H:i:s", strtotime($v["date"]))?></div>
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
        <div class="tab-pane fade" id="loginLogs" role="tabpanel">
            <div class="new-leader-leader-card p-4 mb-4">
                <? if (!empty($loginLogs)) { ?>
                    <div class="position-relative search-in-accord">
                        <input type="text" class="form-control" placeholder="Поиск логов...">
                    </div>
                    <div>
                    <? foreach ($loginLogs as $k => $v) { ?>
                        <div class="new-leader-log-item">
                            <div class="d-flex justify-content-between">
                                <span><?=$v["text"]?></span>
                                <i class="fa-solid fa-copy copyLogs"></i>
                            </div>
                            <div class="text-muted small"><?= $maxLoginLogs - $k ?> | <?=date("d.m.Y H:i:s", strtotime($v["date"]))?></div>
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
        <? if ($canChange) { ?>
        <div class="tab-pane fade" id="management" role="tabpanel">
            <div class="new-leader-leader-card p-4">
                <h4 class="mb-4"><i class="bi bi-sliders me-2"></i>Настройки руководителя</h4>
                <form class="needs-validation" id="change-stat-leader" novalidate method="POST">
                    <div class="row g-3">
                        <div class="col-md-6">
                            <label class="form-label"><i class="fa fa-plus-minus me-2"></i>Изменить баллы</label>
                            <input type="text" class="form-control" placeholder="+10 или -5" id="ball" name="ball" pattern="^-\d+|\+\d+$" maxlength="4">
                            <div class="invalid-feedback">
                                Не верно заполнены баллы!
                            </div>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label"><i class="fa-solid fa-comment-dots me-2"></i></i>Причина изменения</label>
                            <input type="text" class="form-control" placeholder="Укажите причину" name="ballreason" id="ballreason">
                            <div class="invalid-feedback">
                                Не заполнена причина!
                            </div>
                        </div>
                        <hr class="leader-change-hr">
                        <div class="col-md-6">
                            <label class="form-label"><i class="fa fa-plus-minus me-2"></i>Изменить выговоры</label>
                            <input type="text" class="form-control" placeholder="+1 или -1" name="vig" id="vig" pattern="^-\d+|\+\d+$" maxlength="2">
                            <div class="invalid-feedback">
                                Не верно заполнены выговоры!
                            </div>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label"><i class="fa-solid fa-comment-dots me-2"></i></i>Причина изменения</label>
                            <input type="text" class="form-control" placeholder="Укажите причину" name="reasonvigs" id="reasonvigs">
                            <div class="invalid-feedback">
                                Не заполнена причина!
                            </div>
                        </div>
                        <hr class="leader-change-hr">
                        <div class="col-md-6">
                            <label class="form-label"><i class="fa fa-plus-minus me-2"></i>Изменить предупреждения</label>
                            <input type="text" class="form-control" placeholder="+1 или -2" id="pred" name="pred" pattern="^-\d+|\+\d+$" maxlength="3">
                            <div class="invalid-feedback">
                                Не верно заполнены предупреждения!
                            </div>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label"><i class="fa-solid fa-comment-dots me-2"></i></i>Причина изменения</label>
                            <input type="text" class="form-control" placeholder="Укажите причину" name="reasonpred" id="reasonpred">
                            <div class="invalid-feedback">
                                Не заполнена причина!
                            </div>
                        </div>
                        <hr class="leader-change-hr">
                        <div class="col-md-6">
                            <label class="form-label"><i class="fa fa-plus-minus me-2"></i>Изменить дни срока</label>
                            <input type="text" class="form-control" placeholder="+10 или -5" id="days" name="days" pattern="^-\d+|\+\d+$" maxlength="3">
                            <div class="invalid-feedback">
                                Не верно заполнены дни!
                            </div>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label"><i class="fa-solid fa-comment-dots me-2"></i></i>Причина изменения</label>
                            <input type="text" class="form-control" placeholder="Укажите причину" name="reasondays" id="reasondays">
                            <div class="invalid-feedback">
                                Не заполнена причина!
                            </div>
                        </div>
                        <hr class="leader-change-hr">
                        <div class="col-md-6">
                            <label class="form-label"><i class="fa fa-plus-minus me-2"></i>Изменить защиту от предупреждений</label>
                            <input type="text" class="form-control" placeholder="+10 или -5" id="defpreds" name="defpreds" pattern="^-\d+|\+\d+$" maxlength="3">
                            <div class="invalid-feedback">
                                Не верно заполнены!
                            </div>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label"><i class="fa-solid fa-comment-dots me-2"></i></i>Причина изменения</label>
                            <input type="text" class="form-control" placeholder="Укажите причину" name="reasondefpreds" id="reasondefpreds">
                            <div class="invalid-feedback">
                                Не заполнена причина!
                            </div>
                        </div>
                        <hr class="leader-change-hr">
                        <div class="col-md-12">
                            <label class="form-label"><i class="fa-solid fa-comment-dots me-2"></i></i>Примечание</label>
                            <textarea class="form-control leaders-area w-100" rows="3" name="about-leader" placeholder="Пусто..."><?= $leader["about"] ?></textarea>                      
                        </div>
                        <div class="col-md-12">
                            <button class="btn main-btn w-100"><i class="fa-solid fa-floppy-disk me-2"></i>Сохранить изменения</button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
        <? } 
        }?>
    </div>
</div>
<div class="modal fade modal-leader-stat" id="stat-weak" tabindex="-1" aria-labelledby="stat-weak" aria-hidden="true">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-header">
                <h1 class="modal-title fs-6"><?= $leader["nickleader"] ?> - активность по дням</h1>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
            </div>
            <div class="modal-body">
                <table class="table table-sm">
                    <thead>
                        <tr>
                            <th>Дата</th>
                            <th>Онлайн</th>
                            <th>Принятия</th>
                            <th>Увольнения</th>
                            <th>Повышения</th>
                            <th>Входов</th>
                        </tr>
                    </thead>
                    <tbody>
                        <? foreach($statsWeak as $k => $v) { ?>
                            <tr>
                                <td class="<?=$v["inactive"] ? "inactive-user" : ""?> <?=$v["freeDay"] ? "freeDay-online" : ""?>"><?=$k?> (<?=$daysSrcName[ date("w", strtotime($k) )]?>)</td>
                                <td><?=convertSecondsToTime($v["online"])?></td>
                                <td><?=$v["invite"]?></td>
                                <td><?=$v["uninvite"]?></td>
                                <td><?=$v["giverank"]?></td>
                                <td><?=$v["login"]?></td>
                            </tr>
                        <? } ?>
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</div>
<? if ($canRemove) { ?>
    <div class="modal fade" id="snat" tabindex="-1" aria-labelledby="snat" aria-hidden="true">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h1 class="modal-title fs-6">Снять <?= $leader["nickleader"] ?></h1>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
                </div>
                <div class="modal-body w-75 mx-auto">
                    <form class="change-leader-form needs-validation" id="remove-leader" novalidate method="POST">
                        <div class="mb-2">
                            <label for="datelast" class="form-label">Дата</label>
                            <input type="date" name="datelast" class="form-control" id="datelast" value="<?=date("Y-m-d")?>" required>
                            <div class="invalid-feedback">
                                Не верно заполнена дата!
                            </div>
                        </div>
                        <div class="mb-2">
                            <label for="reasonlast" class="form-label">Причина</label>
                            <input type="text" name="reasonlast" class="form-control" id="reasonlast" placeholder="Например: Нрп поведение" required>
                            <div class="invalid-feedback">
                                Не заполнена причина!
                            </div>
                        </div>
                        <button class="btn btn-danger w-100" type="submit">Снять</button>
                    </form>
                </div>
            </div>
        </div>
    </div>
    <div class="modal fade" id="nextSrok" tabindex="-1" aria-labelledby="nextSrok" aria-hidden="true">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h1 class="modal-title fs-6">Перевести на следующий срок <?= $leader["nickleader"] ?></h1>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
                </div>
                <div class="modal-body mx-auto">
                    <form class="needs-validation" id="formNextLeader" novalidate method="POST">
                        <p>Перевести на следующий срок лидера фракции <?=$leader["fullname"]?> <?= $leader["nickleader"] ?>?</p>
                        <p>При переводе на следующий срок лидеру будет добавлено дополнительные 30 дней срока и обнулены выговоры, баллы, предупреждения.</p>
                        <p>Перевести лидера можно при остатке до конца срока меньше 5 дней.</p>
                        <button class="btn main-btn w-100" type="submit" <?=$leader["dayssrok"] - $daysSrok <= 5 ? "" : "disabled"?>>Перевести</button>
                    </form>
                </div>
            </div>
        </div>
    </div>
    <div class="modal fade" id="leaderup" tabindex="-1" aria-labelledby="leaderup" aria-hidden="true">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h1 class="modal-title fs-6">Перевести руководителя <?= $leader["nickleader"] ?></h1>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
                </div>
                <div class="modal-body mx-auto w-75">
                    <form class="change-leader-form needs-validation" id="up-leader" novalidate method="POST">
                        <div class="mb-2">
                            <label for="rankUp" class="form-label">Должность перевода</label>
                            <select class="form-select" name="rankUp" id="rankUp" required>
                                <option selected disabled value="">Выберите...</option>
                                <? foreach($doljnost as $k => $v) { ?> 
                                    <option value="<?=$k?>"><?=$v?></option>   
                                <?}?>
                            </select>
                            <div class="invalid-feedback">
                                Не выбрана должность!
                            </div>
                        </div>
                        <div class="mb-2">
                            <label for="fracUp" class="form-label">Фракция</label>
                            <select class="form-select" name="fracUp" id="fracUp" required>
                                <option selected disabled value="">Выберите...</option>
                                <?
                                foreach (getAllMeFractions($user) as $v) { ?>
                                    <option value="<?= $v["idfrac"] ?>"><?= $v["fullname"] ?></option>
                                <? }
                                ?>
                            </select>
                            <div class="invalid-feedback">
                                Не выбрана фракция!
                            </div>
                        </div>
                        <div class="mb-2">
                            <label for="dateUp" class="form-label">Начало срока</label>
                            <input type="date" class="form-control" name="dateUp" id="dateUp" value="<?= date("Y-m-d") ?>" required>
                            <div class="invalid-feedback">
                                Не указана дата!
                            </div>
                        </div>
                        <div class="mb-2">
                            <label for="reasonUp" class="form-label">Причина</label>
                            <input type="text" class="form-control" name="reasonUp" id="reasonUp" placeholder="Например: собеседование" required>
                            <div class="invalid-feedback">
                                Не указана причина!
                            </div>
                        </div>
                        <button class="btn main-btn w-100" type="submit">Перевести</button>
                    </form>
                </div>
            </div>
        </div>
    </div>
<? } 
if ($canChange) {?>
    <div class="modal fade" id="neaktiv" tabindex="-1" aria-labelledby="neaktiv" aria-hidden="true">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h1 class="modal-title fs-6">Снять неактив <?= $leader["nickleader"] ?></h1>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
                </div>
                <div class="modal-body w-75 mx-auto">
                    <form class="change-leader-form needs-validation" id="formRemoveInactive" novalidate method="POST">
                        <div class="mb-2">
                            <label for="reasonRemoveInactive" class="form-label">Причина</label>
                            <input type="text" name="reasonRemoveInactive" class="form-control" id="reasonRemoveInactive" placeholder="Например: Вышел досрочно" required>
                            <div class="invalid-feedback">
                                Не заполнена причина!
                            </div>
                        </div>
                        <button class="btn btn-danger w-100" type="submit">Снять</button>
                    </form>
                </div>
            </div>
        </div>
    </div>
    <div class="modal fade" id="changeLeaderProfile" tabindex="-1" aria-labelledby="changeLeaderProfile" aria-hidden="true">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h1 class="modal-title fs-6">Изменить данные <?= $leader["nickleader"] ?></h1>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
                </div>
                <div class="modal-body w-75 mx-auto">
                    <form class="change-leader-form needs-validation" id="formChangeLeaderProfile" novalidate method="POST">
                        <div class="mb-2">
                            <label for="nickname" class="form-label">Ник</label>
                            <input type="text" name="nick" class="form-control" id="nickname" value="<?= $leader["nickleader"] ?>" required pattern="^[A-Z][a-zA-z]+_[A-Z][a-zA-Z]+">
                            <div class="invalid-feedback">
                                Ник не верного формата!
                            </div>
                        </div>
                        <div class="mb-2">
                            <label for="idAccount" class="form-label">ID игрового аккаунта</label>
                            <input type="text" name="idAccount" class="form-control" id="idAccount" placeholder="123123" pattern="^\d+$" value="<?=$leader["idAccount"]?>" required>
                            <div class="invalid-feedback">
                                Не заполнен ID аккаунта!
                            </div>
                        </div>
                        <div class="mb-2">
                            <label for="reasonPost" class="form-label">Причина постановления</label>
                            <input type="text" name="reasonPost" class="form-control" id="reasonPost" placeholder="Собеседование" value="<?=$leader["postreason"]?>" required>
                            <div class="invalid-feedback">
                                Причина не может быть пустая
                            </div>
                        </div>
                        <div class="mb-2">
                            <label for="postdate" class="form-label">Дата постановления</label>
                            <input type="date" name="postdate" class="form-control" id="postdate" value="<?=$leader["postdate"]?>" required>
                            <div class="invalid-feedback">
                                Дата не может быть пустая
                            </div>
                        </div>
                        <button class="btn main-btn w-100" type="submit">Сохранить</button>
                    </form>
                </div>
            </div>
        </div>
    </div>
    <div class="modal fade" id="addneaktiv" tabindex="-1" aria-labelledby="addneaktiv" aria-hidden="true">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h1 class="modal-title fs-6">Выдать неактив <?= $leader["nickleader"] ?></h1>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
                </div>
                <div class="modal-body mx-auto w-75">
                    <form class="change-leader-form needs-validation" id="formAddInactive" novalidate method="POST">
                        <div class="mb-2">
                            <label for="firstdateInactive" class="form-label">Дата начала</label>
                            <input type="date" class="form-control" name="firstdateInactive" id="firstdateInactive" required>
                            <div class="invalid-feedback">
                                Не указана дата!
                            </div>
                        </div>
                        <div class="mb-2">
                            <label for="lastdateInactive" class="form-label">Дата окончания</label>
                            <input type="date" class="form-control" name="lastdateInactive" id="lastdateInactive" required>
                            <div class="invalid-feedback">
                                Не указана дата!
                            </div>
                        </div>
                        <div class="mb-2">
                            <label for="reasonInactive" class="form-label">Причина</label>
                            <input type="text" class="form-control" name="reasonInactive" id="reasonInactive" placeholder="Например: заболел" required>
                            <div class="invalid-feedback">
                                Не указана причина!
                            </div>
                        </div>
                        <div class="mb-2">
                            <label for="inactiveurl" class="form-label">Ссылка на заявление на форуме</label>
                            <input type="url" class="form-control" name="inactiveurl" id="inactiveurl" placeholder="Например: https://forum.arizona-rp.com/threads/123123/post-123123">
                            <div class="invalid-feedback">
                                Не указана ссылка!
                            </div>
                        </div>
                        <button class="btn main-btn w-100" type="submit">Добавить</button>
                    </form>
                </div>
            </div>
        </div>
    </div>
    <div class="modal fade" id="getIpLeader" tabindex="-1" aria-labelledby="getIpLeader" aria-hidden="true">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h1 class="modal-title fs-6">Посмотреть IP <?= $leader["nickleader"] ?></h1>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
                </div>
                <div class="modal-body mx-auto" id="container-ip-leader">
                    <form class="change-leader-form needs-validation" id="formGetIpLeader" novalidate method="POST">
                        <p>Вам будет показан REG IP и LAST IP руководителя. Данные будут видны до обновления страницы. Просмотр IP будет записан в логи руководителя.</p>
                        <button class="btn main-btn w-100" type="submit">Посмотреть IP</button>
                    </form>
                </div>
            </div>
        </div>
    </div>
    <div class="modal fade" id="addfreeday" tabindex="-1" aria-labelledby="addfreeday" aria-hidden="true">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h1 class="modal-title fs-6">Выдать освобождение <?= $leader["nickleader"] ?></h1>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
                </div>
                <div class="modal-body w-75 mx-auto">
                    <form class="change-leader-form needs-validation" id="formaddfreeday" novalidate method="POST">
                        <p>Освобождение будет выдано на <?= date("d.m.y")?></p>
                        <div class="mb-2">
                            <label for="reasonaddfreeday" class="form-label">Причина</label>
                            <input type="text" name="reasonaddfreeday" class="form-control" id="reasonaddfreeday" placeholder="Например: Не может играть" required>
                            <div class="invalid-feedback">
                                Не заполнена причина!
                            </div>
                        </div>
                        <button class="btn main-btn w-100" type="submit">Выдать освобождение</button>
                    </form>
                </div>
            </div>
        </div>
    </div>
<? } ?>
<script>
    tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltips"]')
    tooltipList = [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl))

    $('.copyLogs').click(function() {
        let dateTimeText = $(this).closest('.new-leader-log-item').find('.text-muted.small').text().split(' | ')[1];
        let contentText = $(this).closest('.new-leader-log-item').find('span').text().trim();
        
        navigator.clipboard.writeText(dateTimeText + '   ' + contentText).then(function() {
            round_success_noti(`Лог успешно скопирован в буфер обмена!`);
        }, function(err) {            
            round_error_noti(`Ошибка при копировании текста: ${err}`);
        });
    });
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
    <? if ($canChange) { 
        $aboutLeader = (!empty($leader["about"]) ? preg_replace("/\r|\n/", '\n', $leader["about"]) : ""); ?>
        $('#change-stat-leader').on('submit', function(event) {
            event.preventDefault();
            event.stopPropagation();
            $(this).find(".is-invalid").removeClass("is-invalid");
            $(this).find(".is-valid").removeClass("is-valid");

            let isAnyFieldFilled = $('#ball').val() || $('#vig').val() || $('#pred').val() || 
                $('#ballreason').val() || $('#reasonvigs').val() || $('#reasonpred').val() || 
                $('#days').val() || $("#reasondays").val() || $('#defpreds').val() || $('#reasondefpreds').val() || 
                escapeHtml($('textarea[name="about-leader"]').val()) !== `<?=$aboutLeader?>`;
            
            if (isAnyFieldFilled) {
                let isBallFilled = $('#ball').val().trim() !== '';
                let isReasonBallFilled = $('#ballreason').val().trim() !== '';
                if ((isBallFilled && !isReasonBallFilled) || (!isBallFilled && isReasonBallFilled)) {
                    round_error_noti(`Невозможна выдача баллов только по причине или количеству!`);
                    $('#ball').addClass("is-invalid");
                    $('#ballreason').addClass("is-invalid");
                    return;
                }
                let isVigFilled = $('#vig').val().trim() !== '';
                let isReasonVigFilled = $('#reasonvigs').val().trim() !== '';
                if ((isVigFilled && !isReasonVigFilled) || (!isVigFilled && isReasonVigFilled)) {
                    round_error_noti(`Невозможна выдача выговоров только по причине или количеству!`);
                    $('#vig').addClass("is-invalid");
                    $('#reasonvigs').addClass("is-invalid");
                    return;
                }
                let isPredFilled = $('#pred').val().trim() !== '';
                let isReasonPredFilled = $('#reasonpred').val().trim() !== '';
                if ((isPredFilled && !isReasonPredFilled) || (!isPredFilled && isReasonPredFilled)) {
                    round_error_noti(`Невозможна выдача предупреждений только по причине или количеству!`);
                    $('#pred').addClass("is-invalid");
                    $('#reasonpred').addClass("is-invalid");
                    return;
                }
                let isDaysFilled = $('#days').val().trim() !== '';
                let isReasonDaysFilled = $('#reasondays').val().trim() !== '';
                if ((isDaysFilled && !isReasonDaysFilled) || (!isDaysFilled && isReasonDaysFilled)) {
                    round_error_noti(`Невозможна выдача дней только по причине или количеству!`);
                    $('#days').addClass("is-invalid");
                    $('#reasondays').addClass("is-invalid");
                    return;
                }
                let isDefFilled = $('#defpreds').val().trim() !== '';
                let isReasonDefFilled = $('#reasondefpreds').val().trim() !== '';
                if ((isDefFilled && !isReasonDefFilled) || (!isDefFilled && isReasonDefFilled)) {
                    round_error_noti(`Невозможна выдача защиты от предупреждений только по причине или количеству!`);
                    $('#defpreds').addClass("is-invalid");
                    $('#reasondefpreds').addClass("is-invalid");
                    return;
                }
                
                $(this).addClass('was-validated');
                if ($(this)[0].checkValidity()) {                    
                    $(this).find('button[type="submit"]').attr("disabled", "");
                    $(this).find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
                        $.post('/api/site/change-leader.php', {
                        id: <?=$leaderid?>,
                        ball: $('#ball').val(),
                        ballreason: $('#ballreason').val(),
                        vig: $('#vig').val(),
                        reasonvigs: $('#reasonvigs').val(),
                        pred: $('#pred').val(),
                        reasonpred: $('#reasonpred').val(),
                        days: $('#days').val(),
                        reasondays: $('#reasondays').val(),
                        defpreds:  $('#defpreds').val(),
                        reasondefpreds: $('#reasondefpreds').val(),
                        aboutLeader: $('textarea[name="about-leader"]').val()
                    }).done(function(data) {
                        let needupdate = false;
                        data.forEach(element => {if(element.success){round_success_noti(element.msg);needupdate=true;}else{round_error_noti(element.msg)};});
                        $('#change-stat-leader').find('button[type="submit"]').removeAttr("disabled").empty().append("Сохранить");
                        if (needupdate) {getLeader();}
                    })
                    .catch(function(data){
                        round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                        $('#change-stat-leader').find('button[type="submit"]').removeAttr("disabled").empty().append("Сохранить");
                    });
                }                 
            } else {
                round_error_noti("Не выбраны элементы для обнолвения!");
            }
        });

        $("#remove-leader").on("submit", function(event) {
            event.preventDefault();
            event.stopPropagation();

            $(this).addClass('was-validated');

            if ($(this)[0].checkValidity()) {
                $(this).find('button[type="submit"]').attr("disabled", "");
                $(this).find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
                $.post('/api/site/remove-leader.php', {
                    id: <?=$leaderid?>,
                    dateEndSrok: $('#datelast').val(),
                    reason: $("#reasonlast").val()
                }).done(function(data) {
                    if (data.success) {
                        $('#snat').modal('hide');
                        round_success_noti(data.msg);
                        getLeader();
                    } else {
                        $('#remove-leader').find('button[type="submit"]').removeAttr("disabled").empty().append("Снять");
                        round_error_noti(data.msg);
                    }
                })
                .catch(function(data){
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                    $('#remove-leader').find('button[type="submit"]').removeAttr("disabled").empty().append("Сохранить");
                });
            }
        })
        $("#up-leader").on("submit", function(event) {
            event.preventDefault();
            event.stopPropagation();

            $(this).addClass('was-validated');

            if ($(this)[0].checkValidity()) {
                $(this).find('button[type="submit"]').attr("disabled", "");
                $(this).find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
                $.post('/api/site/transfer-leader.php', {
                    id: <?=$leaderid?>,
                    rank: $('#rankUp').val(),
                    fraction: $('#fracUp').val(),
                    dateSrok: $('#dateUp').val(),
                    reason: $("#reasonUp").val()
                }).done(function(data) {
                    if (data.success) {
                        round_success_noti(data.msg);
                        setTimeout(() => location.href=`/checklead.php?id=${data.newID}`, 1000);
                    } else {
                        $('#up-leader').find('button[type="submit"]').removeAttr("disabled").empty().append("Повысить");
                        round_error_noti(data.msg);
                    }
                })
                .catch(function(data){
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                    $('#up-leader').find('button[type="submit"]').removeAttr("disabled").empty().append("Повысить");
                });
            }
        })
        $("#formChangeLeaderProfile").on("submit", function(event) {
            event.preventDefault();
            event.stopPropagation();

            $(this).addClass('was-validated');

            if ($(this)[0].checkValidity()) {
                $(this).find('button[type="submit"]').attr("disabled", "");
                $(this).find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
                $.post('/api/site/change-leader-info.php', {
                    id: <?=$leaderid?>,
                    nick: $('#nickname').val(),
                    idAcc: $('#idAccount').val(),
                    reason: $('#reasonPost').val(),
                    datePost: $("#postdate").val()
                }).done(function(data) {
                    if (data.success) {
                        round_success_noti(data.msg);
                        $('#changeLeaderProfile').modal('hide');
                        getLeader();
                    } else {
                        $('#formChangeLeaderProfile').find('button[type="submit"]').removeAttr("disabled").empty().append("Сохранить");
                        round_error_noti(data.msg);
                    }
                })
                .catch(function(data){
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                    $('#formChangeLeaderProfile').find('button[type="submit"]').removeAttr("disabled").empty().append("Сохранить");
                });
            }
        })
        $("#formAddInactive").on("submit", function(event) {
            event.preventDefault();
            event.stopPropagation();

            $(this).addClass('was-validated');

            if ($(this)[0].checkValidity()) {
                $(this).find('button[type="submit"]').attr("disabled", "");
                $(this).find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
                $.post('/api/site/add-leader-inactive.php', {
                    id: <?=$leaderid?>,
                    fdate: $('#firstdateInactive').val(),
                    ldate: $('#lastdateInactive').val(),
                    reason: $('#reasonInactive').val(),
                    url: $("#inactiveurl").val()
                }).done(function(data) {
                    if (data.success) {
                        round_success_noti(data.msg);
                        $('#addneaktiv').modal('hide');
                        getLeader();
                    } else {
                        $('#formAddInactive').find('button[type="submit"]').removeAttr("disabled").empty().append("Добавить");
                        round_error_noti(data.msg);
                    }
                })
                .catch(function(data){
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                    $('#formAddInactive').find('button[type="submit"]').removeAttr("disabled").empty().append("Добавить");
                });
            }
        })
        $("#formNextLeader").on("submit", function(event) {
            event.preventDefault();
            event.stopPropagation();
            $(this).find('button[type="submit"]').attr("disabled", "");
            $(this).find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
            $.post('/api/site/continue-leader.php', {
                id: <?=$leaderid?>,
            }).done(function(data) {
                if (data.success) {
                    round_success_noti(data.msg);
                    $('#nextSrok').modal('hide');
                    getLeader();
                } else {
                    $('#formNextLeader').find('button[type="submit"]').removeAttr("disabled").empty().append("Перевести");
                    round_error_noti(data.msg);
                }
            })
            .catch(function(data){
                round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                $('#formNextLeader').find('button[type="submit"]').removeAttr("disabled").empty().append("Перевести");
            });
        })
        $("#formRemoveInactive").on("submit", function(event) {
            event.preventDefault();
            event.stopPropagation();

            $(this).addClass('was-validated');

            if ($(this)[0].checkValidity()) {
                $(this).find('button[type="submit"]').attr("disabled", "");
                $(this).find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
                $.post('/api/site/remove-leader-inactive.php', {
                    id: <?=$leaderid?>,
                    reason: $('#reasonRemoveInactive').val(),
                }).done(function(data) {
                    if (data.success) {
                        round_success_noti(data.msg);
                        $('#neaktiv').modal('hide');
                        getLeader();
                    } else {
                        $('#formRemoveInactive').find('button[type="submit"]').removeAttr("disabled").empty().append("Снять");
                        round_error_noti(data.msg);
                    }
                })
                .catch(function(data){
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                    $('#formRemoveInactive').find('button[type="submit"]').removeAttr("disabled").empty().append("Снять");
                });
            }
        })
        $("#formGetIpLeader").on("submit", function(event) {
            event.preventDefault();
            event.stopPropagation();
            $(this).find('button[type="submit"]').attr("disabled", "");
            $(this).find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
            $.post('/api/site/getIp-leader.php', {
                id: <?=$leaderid?>,
            }).done(function(data) {
                if (data.success) {
                    round_success_noti(data.msg);
                    $("#container-ip-leader").empty();
                    $("#container-ip-leader").append(data.data);
                } else {
                    $('#formGetIpLeader').find('button[type="submit"]').removeAttr("disabled").empty().append("Посмотреть IP");
                    round_error_noti(data.msg);
                }
            })
            .catch(function(data){
                round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                $('#formGetIpLeader').find('button[type="submit"]').removeAttr("disabled").empty().append("Посмотреть IP");
            });
        })
        function escapeHtml(html) {
            return html
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");
        }
    <? } 
    if ($canShowLeader and $leader["active"]) { ?>
        $("#formaddfreeday").on("submit", function(event) {
            event.preventDefault();
            event.stopPropagation();

            $(this).addClass('was-validated');

            if ($(this)[0].checkValidity()) {
                $(this).find('button[type="submit"]').attr("disabled", "");
                $(this).find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
                $.post('/api/site/add-free-day-leader.php', {
                    id: <?=$leaderid?>,
                    reason: $("#reasonaddfreeday").val()
                }).done(function(data) {
                    if (data.success) {
                        $('#addfreeday').modal('hide');
                        round_success_noti(data.msg);
                        getLeader();
                    } else {
                        $('#formaddfreeday').find('button[type="submit"]').removeAttr("disabled").empty().append("Выдать освобождение");
                        round_error_noti(data.msg);
                    }
                })
                .catch(function(data){
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                    $('#formaddfreeday').find('button[type="submit"]').removeAttr("disabled").empty().append("Выдать освобождение");
                });
            }
        })
    <? } ?>
</script>
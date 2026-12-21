<?php 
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
    if (empty($_SESSION["server"])) { ?>
        <div class="text-center py-5">
            <h3>Не выбран сервер отображения!</h3>
            <a class="btn main-btn" data-bs-toggle="modal" data-bs-target="#changeServer"><i class="fa-solid fa-globe"></i> Выбрать сервер</a>
        </div> 
    <? exit;    
    }
    if (empty($_GET["date"])) { 
        exit;
    }

    $logs = [];

    $server = $_SESSION["server"];
    $nickSearch = !empty($_GET["nick"]) ? trim($_GET["nick"]) : "";
    $date = !empty($_GET["date"]) ? trim($_GET["date"]) : "";
    
    $queryRanks = $DB->prepare("SELECT * FROM `leaderlogs` LEFT JOIN `leaders` ON idLeader = idlead WHERE idServerChanges = $server and (`whoChangeLeader` LIKE ? OR `nickleader` LIKE ?) AND `datetimeChange` LIKE ? ORDER BY `datetimeChange` DESC LIMIT 50");
    $queryRanks->execute(['%' . $nickSearch . '%','%' . $nickSearch . '%', $date."%"]);
    $logs = $queryRanks->fetchAll();

    $queryRanks = $DB->prepare("SELECT * FROM `userslogs` LEFT JOIN `users` ON idUser = id WHERE idServerChanges = $server and (`whoChangeUser` LIKE ? OR `nick` LIKE ?) AND `datetimeChange` LIKE ? ORDER BY `datetimeChange` DESC LIMIT 50");
    $queryRanks->execute(['%' . $nickSearch . '%','%' . $nickSearch . '%', $date."%"]);
    $logs = array_merge($logs, $queryRanks->fetchAll());

    uasort($logs, function ($a, $b) {
        return $b['datetimeChange'] <=> $a['datetimeChange'];
    });
    foreach($logs as $v) { ?>
        <div class="card mb-3">
            <div class="card-body">
                <p class="mb-1 d-flex justify-content-between" style="color: var(--white-color)">
                    <span>
                    <?
                        if (isset($v["whoChangeLeaderAdmin"])) {
                            $toolsAdmin = ($v["whoChangeLeaderAdmin"] ? "[Разработчик]" : "");
                        } else {
                            $toolsAdmin = ($v["whoChangeUserAdmin"] ? "[Разработчик]" : "");
                        }
                        switch ($v["typeLog"]) {
                            // leaders
                            case ("ADD_LEADER"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} назначил пользователя {$v["nickleader"]} на должность {$v["newValue"]}"; break;
                            case ("UP_LEADER_ADD"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} повысил пользователя {$v["nickleader"]} на должность {$v["newValue"]} [Прошлая должность: {$v["oldValue"]}]"; break;
                            case ("UP_LEADER_REMOVE"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} повысил пользователя {$v["nickleader"]} на должность {$v["newValue"]} по причине {$v["reason"]}"; break;
                            case ("ACCEPT_INACTIVE"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} установил неактиву руководителя {$v["nickleader"]} значение {$v["valueChange"]} [Причина неактива: {$v["reason"]} | Срок с {$v["oldValue"]} по {$v["newValue"]}]"; break;
                            case ("ADD_INACTIVE"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} установил неактив руководителю {$v["nickleader"]} [Причина неактива: {$v["reason"]} | Срок с {$v["oldValue"]} по {$v["newValue"]}]"; break;
                            case ("REMOVE_INACTIVE"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} досрочно завершил неактив руководителя {$v["nickleader"]} по причине {$v["reason"]}"; break;
                            case ("GET_IP"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} посмотрел IP Адрес руководителя {$v["nickleader"]}"; break;
                            case ("SEND_INACTIVE"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} отправил заявку на неактив [Причина неактива: {$v["reason"]} | Срок с {$v["oldValue"]} по {$v["newValue"]}]"; break;
                            case ("REMOVE_LEADER"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} снял руководителя {$v["nickleader"]} с должности {$v["newValue"]} по причине: {$v["reason"]}"; break;
                            case ("UPDATE_LEADER_POSTREASON"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил причину постановления пользователя {$v["nickleader"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                            case ("UPDATE_LEADER_POSTDATE"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил дату постановления пользователя {$v["nickleader"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                            case ("UPDATE_LEADER_IDACCOUNT"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил ID аккаунта пользователя {$v["nickleader"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                            case ("UPDATE_LEADER_NICK"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил ник руководителя {$v["nickleader"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                            case ("CHANGE_BALLS"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил баллы руководителя {$v["nickleader"]} на {$v["valueChange"]} по причине {$v["reason"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                            case ("CHANGE_DAYS"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил дни срока руководителя {$v["nickleader"]} на {$v["valueChange"]} по причине {$v["reason"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                            case ("CHANGE_VIGS"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил выговоры руководителя {$v["nickleader"]} на {$v["valueChange"]} по причине {$v["reason"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                            case ("CHANGE_PREDS"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил предупреждения руководителя {$v["nickleader"]} на {$v["valueChange"]} по причине {$v["reason"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]";break;
                            case ("CHANGE_ABOUT"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил примечание руководителя {$v["nickleader"]}"; break;
                            case ("CHANGE_DEFS"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} изменил защиту от предупреждений руководителя {$v["nickleader"]} на {$v["valueChange"]} по причине {$v["reason"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                            case ("NEXT_LEADER"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} выдал следующий срок руководителя {$v["nickleader"]}"; break;
                            case ("ADD_FREE_DAY"):
                                echo "{$v["permWhoChangeLeader"]} {$v["whoChangeLeader"]} {$toolsAdmin} выдал освобождение от нормы руководителю {$v["nickleader"]} на {$v["valueChange"]} по причине {$v["reason"]}"; break;
                            // user
                            case ("CHANGE_MY_NICK"):
                                echo "{$v["permWhoChangeUser"]} {$v["whoChangeUser"]} изменил себе ник [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                            case ("CHANGE_ROLES"):
                                echo "{$v["permWhoChangeUser"]} {$v["whoChangeUser"]} {$toolsAdmin} изменил должность пользователю {$v["nick"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                            case ("CHANGE_USER_NICK"):
                                echo "{$v["permWhoChangeUser"]} {$v["whoChangeUser"]} {$toolsAdmin} изменил ник пользователю {$v["nick"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                            case ("REMOVE_USER"):
                                echo "{$v["permWhoChangeUser"]} {$v["whoChangeUser"]} {$toolsAdmin} отключил учетную запись пользователю {$v["nick"]} по причине {$v["reason"]}"; break;
                            case ("UNREMOVE_USER"):
                                echo "{$v["permWhoChangeUser"]} {$v["whoChangeUser"]} {$toolsAdmin} включил учетную запись пользователю {$v["nick"]}"; break;
                            case ("CHANGE_SERVER"):
                                echo "{$v["permWhoChangeUser"]} {$v["whoChangeUser"]} {$toolsAdmin} изменил сервер пользователю {$v["nick"]} [Было: {$v["oldValue"]} | Стало: {$v["newValue"]}]"; break;
                            default:
                                echo "Действие неотформатировано: {$v["typeLog"]}"; break;
                        } 
                    ?>
                    </span>
                    <i class="fa-solid fa-copy copyLogs"></i>
                </p>
                <div class="d-flex justify-content-between align-items-end">
                <p class="mb-0 d-inline"><?= date("d.m.Y H:i:s", strtotime($v["datetimeChange"]))?></p>
                <? if (isset($v["whoChangeUserAdmin"])) { ?>
                <p class="mb-0"><a href="/profile.php?id=<?=$v["id"]?>">Профиль меняющего</a><br><a href="/profile.php?id=<?=$v["id"]?>">Профиль меняемого</a></p>
                <? } else {?>
                    <p class="mb-0"><a href="/profile.php?id=<?=$v["idWhoChangeLeader"]?>">Профиль меняющего</a><br><a href="/profile.php?id=<?=$v["idlead"]?>">Профиль меняемого</a></p>
                <? } ?>
                </div>
            </div>
        </div>
    <? }
    if (!empty($logs)) { ?>
        <script>
            $('.copyLogs').click(function() {
                let dateTimeText = $(this).closest('.card-body').find('.mb-0.d-inline').text().trim();
                let contentText = $(this).closest('.card-body').find('span').text().trim();

                navigator.clipboard.writeText(dateTimeText + '   ' + contentText).then(function() {
                    round_success_noti(`Лог успешно скопирован в буфер обмена!`);
                }, function(err) {
                    round_error_noti(`Произошла ошибка при копировании текста: ${err}`);
                });
            });
            tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltips"]')
            tooltipList = [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl))
        </script>
    <? } else { ?>
        <h5 class="text-center pt-2">Логи не найдены.</h5>
    <? }
?>
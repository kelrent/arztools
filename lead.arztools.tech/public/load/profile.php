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
    if (empty($_GET["id"]) or (!checkDostup($user, "ITS_ADMIN") and $user["id"] != $_GET["id"])) {
        exit;
    }
    
    $profileid = $_GET["id"];
    $userload = userforid($profileid);
    if (empty($userload)) { ?>
        <div class="position-absolute top-50 start-50 translate-middle text-center">
            <h2>Ошибка при загрузке пользователя! Указан наверный ID.</h2>
            <a href="/profile.php" class="btn main-btn">Вернуться назад</a>
        </div>
    <? exit;
    } 
    $userload["spheres"] = get_spheres($userload["sphereid"]);
    $iduser = $userload["id"];
    
    if (!empty($userload["idds"])) {
        downloadAvatar($userload["idds"]);
    }

    $server_names = getFormatedServerList();
?>
<div class="user-content">
    <div class="user-banner">
        <?= !empty(getBanner($userload["idds"])) ? '<img src="' . getBanner($userload["idds"]) . '" class="banner-img">' : "" ?>
    </div>
    <div class="profile-avatar-block">
        <img src="<?= getAvatar($userload["idds"]) ?>" alt="user-avatar" class="profile-avatar">
        <span data-bs-toggle="tooltips" data-bs-html="true" data-bs-title="<?= userOnline($userload["lastonline"]) ? "Пользователь онлайн" : "Последний онлайн<br>" . date("d.m.Y H:i:s", strtotime($userload["lastonline"])) ?>" class="<?= userOnline($userload["lastonline"]) ? "online-marker" : "offline-marker" ?>"></span>
    </div>
    <h5 class="my-1"><?= $userload["nick"] ?></h5>
    <span class="role-base badge rounded-pill px-3 spheres"><?= $userload["rolename"] ?></span>
    <?
    foreach ($userload["spheres"] as $v) { ?> 
        <span class="badge rounded-pill px-3 mt-1 spheres sphere-base" style="background-color: <?=$v["colorSphere"]?>;"><?= $v["namesphere"] ?></span> <?
    }
    if ($userload["remove"] == 1) { ?>
        <span class="badge text-bg-danger rounded-pill px-3 spheres mt-1">Аккаунт отключен</span>
    <? }
    ?>
</div>
<div class="cabinet-main">
    <div class="profile-nav mb-2">
        <div class="d-flex profile-tabs flex-wrap" role="tablist">
            <button class="nav-link active px-2" id="home-tab" data-bs-toggle="tab" data-bs-target="#home-tab-pane" type="button" role="tab" aria-controls="home-tab-pane" aria-selected="true">Главная</button>
            <button class="nav-link px-2" id="leaders-tab" data-bs-toggle="tab" data-bs-target="#leaders-tab-pane" type="button" role="tab" aria-controls="leaders-tab-pane" aria-selected="false">Руководство</button>
        </div>
        <div class="cabinet-block">
        <? if (!empty($userload["idds"])) { ?>
                <a href="https://discord.com/users/<?= $userload["idds"] ?>" target="_blank" class="btn main-btn-outline mx-1 mb-1"><i class="fa-brands fa-discord"></i> Discord</a>
            <? } else { ?>
                <a class="btn btn-outline-danger mb-1 mx-1" data-bs-toggle='tooltips' data-bs-title='У пользователя не привязан Discord'><i class="fa-brands fa-discord"></i> Discord</a>
            <? } 
            if (!empty($userload["vkid"])) { ?>
                <a href="https://vk.ru/id<?= $userload["vkid"] ?>" target="_blank" class="btn main-btn-outline mb-1"><i class="fa-brands fa-vk"></i> VK</a>
            <? } else { ?>
                <a class="btn btn-outline-danger mb-1" data-bs-toggle='tooltips' data-bs-title='У пользователя не привязан VK'><i class="fa-brands fa-vk"></i> VK</a>
            <? } ?>
        </div>
    </div>
    <div class="tab-content">
        <div class="tab-pane fade show active" id="home-tab-pane" role="tabpanel" aria-labelledby="home-tab" tabindex="0">
            <div class="profile-active">
                <div class="d-flex online-card flex-column mb-3">
                    <div class="card">
                        <div class="card-header text-center">
                            Основная информация
                        </div>
                        <div class="card-body">
                            <p class="card-subtitle mb-2 text-body-secondary fs-7">О пользователе</p>
                            <p class="mb-2"><i class="fa-solid fa-user me-3" data-bs-toggle='tooltips' data-bs-title='Пользователь'></i><?= $userload["nick"] ?></p>
                            <p class="mb-2"><i class="fa-solid fa-id-badge me-3" data-bs-toggle='tooltips' data-bs-title='ID'></i>ID: <?= $userload["id"] ?></p>
                            <p class="mb-2"><i class="fa-solid fa-briefcase me-3" data-bs-toggle='tooltips' data-bs-title='Роль'></i><?= getScrRoleUser($userload) ?></p>
                            <p class="mb-2"><i class="fa-solid fa-user-plus me-3" data-bs-toggle='tooltips' data-bs-title='Регистрация'></i><?= date("d.m.Y H:i:s", strtotime($userload["datereg"])) ?></p>
                            <p class="mb-3"><i class="fa-solid fa-globe me-3" data-bs-toggle='tooltips' data-bs-title='Сервер'></i><?= !empty($userload["primeServer"]) ? "{$server_names[$userload["primeServer"]]["name"]} [{$userload["primeServer"]}]" : "Не закреплен" ?></p>
                            <p class="card-subtitle mb-2 text-body-secondary fs-7">Должности</p>
                            <p class="mb-2"><i class="fa-solid fa-user-clock me-3" data-bs-toggle='tooltips' data-bs-title='Последнее изменение ролей'></i><?= $userload["stage"] > 1 ? daysOnLastChange($userload["dateChangeRole"]) : "Нет должности" ?></p>
                            <p class="mb-1"><i class="fa-solid fa-business-time me-3" data-bs-toggle='tooltips' data-bs-title='Руководящие должности'></i><?= getScrLeaders($iduser) ?></p>
                        </div>
                    </div>
                    <?= ((($user["stage"] > $userload["stage"] and ($user["primeServer"] == $userload["primeServer"] or empty($userload["primeServer"]))) or $user["admin"] == 1) and checkDostup($user, "CHANGE_USER") and ($userload["remove"] == 0 or $user["admin"] == 1)) ? '<a data-bs-toggle="modal" data-bs-target="#changeuser" class="btn main-btn mt-3"><i class="fa-solid fa-pencil"></i> Изменить пользователя</a>' : "" ?>
                </div>
                <div class="card mb-3 profile-history">
                    <div class="card-header text-center">
                        Последние действия
                    </div>
                    <ul class="list-group list-group-flush profile-history-ul">
                        <?
                        $query = $DB->prepare("SELECT * FROM userslogs WHERE idUser = ? ORDER BY datetimeChange DESC LIMIT 10");
                        $query->execute([$iduser]);
                        $i = 0;
                        while ($row = $query->fetch()) { $i++; ?>
                            <li class="list-group-item d-flex border border-0 pb-0">
                                <span class="step-icon step-icon-pseudo step-icon-soft-dark"></span>
                                <div>
                                    <?
                                    $toolsAdmin = ($row["whoChangeUserAdmin"] ? "[Разработчик]" : "");
                                    switch ($row["typeLog"]) {
                                        case ("CHANGE_MY_NICK"):
                                            echo "{$row["permWhoChangeUser"]} {$row["whoChangeUser"]} изменил себе ник [Было: {$row["oldValue"]} | Стало: {$row["newValue"]}]"; break;
                                        case ("CHANGE_ROLES"):
                                            echo "{$row["permWhoChangeUser"]} {$row["whoChangeUser"]} {$toolsAdmin} изменил должность [Было: {$row["oldValue"]} | Стало: {$row["newValue"]}]"; break;
                                        case ("CHANGE_USER_NICK"):
                                            echo "{$row["permWhoChangeUser"]} {$row["whoChangeUser"]} {$toolsAdmin} изменил ник [Было: {$row["oldValue"]} | Стало: {$row["newValue"]}]"; break;
                                        case ("REMOVE_USER"):
                                            echo "{$row["permWhoChangeUser"]} {$row["whoChangeUser"]} {$toolsAdmin} отключил учетную запись по причине {$row["reason"]}"; break;
                                        case ("UNREMOVE_USER"):
                                            echo "{$row["permWhoChangeUser"]} {$row["whoChangeUser"]} {$toolsAdmin} включил учетную запись"; break;
                                        case ("CHANGE_SERVER"):
                                            echo "{$row["permWhoChangeUser"]} {$row["whoChangeUser"]} {$toolsAdmin} изменил сервер пользователя [Было: {$row["oldValue"]} | Стало: {$row["newValue"]}]"; break;
                                        default:
                                            echo "Действие неотформатировано: {$row["typeLog"]}"; break;
                                    } ?>
                                    <br>
                                    <span class="date-text"><?= $i ?> | <?= $row["datetimeChange"] ?></span>
                                </div>
                            </li>
                        <? }
                        if ($i == 0) { ?>
                            <div class="profile-empty py-4">
                                <img src="/img/oc-error.svg">
                                <p>Пусто...</p>
                            </div>
                        <? }
                        ?>
                    </ul>
                </div>
            </div>
        </div>
        <div class="tab-pane fade" id="leaders-tab-pane" role="tabpanel" aria-labelledby="leaders-tab" tabindex="0">
            <div class="card mb-3">
                <div class="card-header text-center">
                    Руководящие должности
                </div>
                <div class="table-fix">
                    <?
                    $query = $DB->prepare("SELECT * FROM leaders LEFT JOIN fractions ON vidfrac = idfrac WHERE iduser = ? ORDER BY postdate DESC");
                    $query->execute([$iduser]);
                    $i = 0;
                    while ($row = $query->fetch()) { $i++;
                        if ($i == 1) { ?>
                            <table class="table table-leader-main mb-0" id="filterTable">
                                <thead>
                                    <tr class="table-leader-header">
                                        <th scope="col">#</th>
                                        <th scope="col">Профиль</th>
                                        <th scope="col">Поставлен</th>
                                        <th scope="col">Статус</th>
                                        <th scope="col">Баллы</th>
                                        <th scope="col">Выговоры</th>
                                        <th scope="col">Предупреждения</th>
                                    </tr>
                                </thead>
                                <tbody>
                        <? } ?>
                        <tr class="table-leader-block profile-leaders-history">
                            <th valign="middle" scope="row"><?= $i ?></th>
                            <td valign="middle"><a class="nav-link" href="/checklead.php?id=<?= $row["idlead"] ?>"><span class="profile-leaders-nick"><?= $row["nickleader"] ?>[<?= $row["serverLeader"] ?>]</span><br><span class="second-span"><?= $row["rank"] ?> <?= $row["fullname"] ?></span></a></td>
                            <td valign="middle"><span><?= $row["postreason"] ?></span><br><span class="second-span"><?= $row["postdate"] ?></span></td>
                            <td valign="middle">
                                <?php if (!$row["active"]): ?>
                                    <?= $row["lastreason"] ?><br>
                                    <span class='second-span'><?= $row["lastdate"] ?></span>
                                <?php else: ?>
                                    <span style="color: #60ee60;">Активен</span>
                                <?php endif; ?>
                            </td>
                            <td valign="middle"><?= $row["balls"] ?></td>
                            <td valign="middle"><?= $row["vigs"] ?>/3</td>
                            <td valign="middle"><?= $row["preds"] ?>/2</td>
                        </tr>
                    <? }
                    if ($i == 0) { ?>
                            <div class="profile-empty py-4">
                                <img src="/img/oc-error.svg">
                                <p>Пусто...</p>
                            </div>
                    <? } else { ?>
                        </tbody>
                    </table>
                    <? } ?>
                </div>
            </div>
        </div>
    </div>
</div>
<? if (checkDostup($user, "CHANGE_USER") and ($user["stage"] > $userload["stage"] or $user["admin"] == 1) and ($userload["remove"] == 0 or $user["admin"] == 1)) { ?>
    <div class="modal fade" id="changeuser" tabindex="-1" aria-labelledby="changeuser" aria-hidden="true">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h1 class="modal-title fs-6">Изменить пользователя <?= $userload["nick"] ?>[<?= $userload["id"] ?>]</h1>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
                </div>
                <div class="modal-body">
                    <div class="needs-validation" novalidate>
                        <div class="d-flex justify-content-between align-items-center">
                            <span>Изменить ник</span>
                            <div class="setwidth">
                                <div class="mb-2">
                                    <label for="nickname" class="form-label">Ник</label>
                                    <input type="text" name="nick" class="form-control" id="nickname" value="<?= $userload["nick"] ?>" required pattern="^[A-Z][a-zA-z]+_[A-Z][a-zA-Z]+">
                                    <div class="invalid-feedback">
                                        Ник не верного формата!
                                    </div>
                                </div>
                            </div>
                        </div>
                        <hr>
                        <div class="d-flex justify-content-between align-items-center">
                            <span>Изменить доступ</span>
                            <div class="setwidth">
                                <? if ($user["admin"]) { ?>
                                    <div class="mb-2">    
                                        <label for="server-change" class="form-label">Сервер</label>
                                        <select class="form-select" name="server-change" id="server-change" required>
                                            <option selected disabled value="">Выберите...</option>
                                            <? 
                                                foreach ($server_names as $k => $v) { ?>
                                                    <option value="<?= $k ?>" 
                                                        <?= 
                                                            !empty($userload["primeServer"]) ? ($userload["primeServer"] == $k ? "selected" : "") :
                                                            (!empty($_SESSION["server"]) && $_SESSION["server"] == $k ? "selected" : "") 
                                                        ?> 
                                                        <?= !$v["active"] ? "disabled" : "" ?>>
                                                        [<?= $k ?>] <?= $v["name"] ?>
                                                    </option>
                                                <? }
                                            ?>
                                        </select>
                                        <div class="invalid-feedback">
                                            Не выбрана должность!
                                        </div>                
                                    </div>
                                <? } else { ?>
                                    <p>Будет доступен сервер <?=$server_names[$user["primeServer"]]["name"]?>[<?=$user["primeServer"]?>]</p>
                                <? } ?>
                                <div id="role-wrap">
                                </div>
                                <div id="sphere-wrap"></div>
                            </div>
                        </div>
                        <? if (checkDostup($user, "DENIED_USER") and $userload["remove"] == 0) { ?>
                            <hr>
                            <div class="d-flex justify-content-between align-items-center">
                                <div>
                                    <span>Отключить аккаунт</span>
                                    <p class="card-subtitle mb-2 text-body-secondary">Человек больше не сможет в нем авторизоватся, соцсети будут освобождены</p>
                                </div>
                                <div class="setwidth">
                                    <input name="unsetaccount" class="btn btn-danger w-100" type="submit" onclick="removeuser()" value="Отключить">
                                </div>
                            </div>
                        <? } ?>
                        <? if ($userload["remove"] == 1 and $user["admin"] == 1) {
                            $status = (checkFreeDS($userload["idds"]) and checkFreeVK($userload["vkid"])); ?>
                            <hr>
                            <div class="d-flex justify-content-between align-items-center">
                                <div>
                                    <span>Включить аккаунт</span>
                                    <p class="card-subtitle mb-2 text-body-secondary">Статус соцсетей: <?= $status ? "<span class='text-success-lime'>Свободны</span>" : "<span class='text-danger'>Заняты</span><br>ВК или Дискорд используются на другом аккаунте" ?></p>
                                </div>
                                <div class="setwidth">
                                    <input name="unsetaccount" <?= $status ? "" : "disabled" ?> class="btn btn-success w-100" type="submit" onclick='removeuser_cont("unban")' value="Включить">
                                </div>
                            </div>
                        <? } ?>
                        <input name="setsettings" class="btn main-btn w-100" type="submit" onclick="changeuser()" value="Сохранить">
                    </div>
                </div>
            </div>
        </div>
    </div>
    <div class="modal fade" id="removeuser" tabindex="-1" aria-labelledby="removeuser" aria-hidden="true">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h1 class="modal-title fs-6">Отключить пользователя <?= $userload["nick"] ?>[<?= $userload["id"] ?>]</h1>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
                </div>
                <div class="modal-body">
                    <p>Уверены что хотите отключить аккаунт?</p>
                    <? $leader = getActualLeader($iduser);
                    if (!empty($leader)) { ?>
                        <p class="text-danger">Данный пользователь является руководителем! Отключение аккаунта приведет к снятию с должности.</p>
                    <? } ?>
                    <div class="mb-2">
                        <label for="reasonRemove" class="form-label">Для подтверждения действия введите причину отключения</label>
                        <input type="text" name="reasonRemove" class="form-control" id="reasonRemove" placeholder="Например: вредительство">
                    </div>
                    <p class="text-danger text-center">Данное действие необратимо!</p>
                    <input name="unsetaccount" class="btn btn-danger w-100" onclick="removeuser_cont('ban')" type="submit" value="Отключить">
                </div>
            </div>
        </div>
    </div>
<? } ?>
<script>
    <? if (checkDostup($user, "CHANGE_USER") and ($user["stage"] > $userload["stage"] or $user["admin"] == 1)) { ?>
        userid = <?= $userload["id"] ?>;

        if (window.location.href.indexOf('#changeuser') != -1) {
            history.replaceState(null, null, ' ');
            $('#changeuser').modal('show');
        }

        function removeuser() {
            $('#changeuser').modal('hide');
            $('#removeuser').modal('show');
        }

        function removeuser_cont(oper) {
            let reason = $("#reasonRemove").val();
            $.post("/api/site/remove-user.php", {
                "userid": userid,
                "reason": reason,
                "operation": oper
            }).done(function(data) {
                if (data.success) {
                    $('#changeuser').modal('hide');
                    $('#removeuser').modal('hide');
                    round_success_noti('Статус аккаунта успешно изменен!');
                    profile();
                } else {
                    round_error_noti(data.msg);
                }
            }).catch(function(data) {
                round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
            })
        }

        function changeuser() {
            let roleid = $("#role").val();
            let nick = $("#nickname").val();
            let server = <?= $user["admin"] ? '$("#server-change").val()' : '"' . $user["primeServer"] . '"' ?>;
            let sphere = Object.values($("#example-getting-started option:selected").map(function(a, item) {
                return item.value;
            }));
            sphere.length = sphere.length - 2;
            sphere = sphere.join(';');
            if (sphere.length > 0) {
                sphere += ";";
            }

            $.post("/api/site/change-user.php", {
                "userid": userid,
                "roleid": roleid,
                "nick": nick,
                "sphere": sphere,
                "server": server
            }).done(function(data) {
                if (data.success) {
                    $('#changeuser').modal('hide');
                    round_success_noti(data.msg);
                    profile();
                } else {
                    round_error_noti(data.msg);
                }
            }).catch(function(data) {
                round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
            })
        }
        loadSpheres()
        loadRole()
        $('#server-change').change(function() {
            loadRole()
        })
        function loadRole() {
            let server = <?= $user["admin"] ? '$("#server-change").val()' : '"' . $user["primeServer"] . '"' ?>;

            $.post("/api/site/get-roles.php", {
                "userid": userid,
                "server": server
            }).done(function(data) {
                $("#role-wrap").empty();
                $("#role-wrap").append(data);
                loadSpheres();
                $("#role").change(function() {
                    loadSpheres()
                })
            }).catch(function(data) {
                round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
            })

        }

        function loadSpheres() {
            let server = <?= $user["admin"] ? '$("#server-change").val()' : '"' . $user["primeServer"] . '"' ?>;
            let roleid = $("#role").val();
            $.post("/api/site/get-spheres.php", {
                "userid": userid,
                "roleid": roleid,
                "server": server
            }).done(function(data) {
                $("#sphere-wrap").empty();
                $("#sphere-wrap").append(data);

                $('#example-getting-started').multiselect({
                    buttonClass: 'form-select multi-fix',
                    templates: {
                        button: '<button type="button" class="multiselect dropdown-toggle" data-bs-toggle="dropdown"><span class="multiselect-selected-text"></span></button>',
                    }
                });
            }).catch(function(data) {
                round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
            })
        }
    <? } ?>
    tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltips"]')
    tooltipList = [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl))

    theads = document.querySelectorAll("#filterTable thead");
    theads.forEach(thead => thead.addEventListener("click", evt => getSort(evt)));
</script>
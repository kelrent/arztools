<?php
function headerBlock($user)
{
    $server_names = getFormatedServerList(); ?>
    <header class="header" id="header">
        <div class="header_toggle"><i class="fa-solid fa-bars" id="header-toggle"> </i></div>
        <div class="dropdown">
            <a href="#" role="button" id="menuprofile" data-bs-toggle="dropdown" aria-expanded="false" class="d-flex align-items-center"><img src="<?= getAvatar($user["idds"]) ?>" alt="user-avatar" width="40" height="40" class="rounded-circle"></a>
            <div class="dropdown-menu profile-dropdown-new p-0">
                <div class="card p-0">
                    <div class="card-body text-center p-0">
                        <img src="<?= getAvatar($user["idds"]) ?>" alt="user-avatar" class="dropdown-avatar mt-3">
                        <h5 class="mt-2"><?= $user["nick"] ?></h5>
                        <h6 class="mt-2 text-body-secondary"><?= getScrRoleUser($user) ?><?= !empty($user["primeServer"]) ? " <span data-bs-toggle='tooltip' data-bs-title='{$server_names[$user["primeServer"]]["name"]}'>[{$user["primeServer"]}]</span>" : "" ?></h6>
                        <hr class="m-0">
                        <div style="height:10rem;" class="text-start">
                            <ul class="nav d-flex flex-column mb-2 pb-1">
                                <li><a class="dropdown-item" href="/profile.php?id=<?= $user["id"] ?>"><i class="fa-regular fa-id-card"></i> Мой профиль</a></li>
                                <?= checkDostup($user, "CHANGE_MY_NICK") ? '<li><a class="dropdown-item" data-bs-toggle="modal" data-bs-target="#changenick"><i class="fa-solid fa-user-gear"></i> Изменить ник</a></li>' : "" ?>
                                <?= $user["admin"] == 1 ? '<li><a class="dropdown-item" data-bs-toggle="modal" data-bs-target="#changeServer"><i class="fa-solid fa-globe"></i> Изменить сервер</a></li>' : "" ?>
                            </ul>
                        </div>
                    </div>
                    <div class="card-footer">
                        <a class="btn main-btn-outline w-100" href="/auth.php?action=logout"><i class="fa-solid fa-right-from-bracket"></i> Выйти</a>
                    </div>
                </div>
            </div>
        </div>
    </header>
    <div class="l-navbar" id="nav-bar">
        <nav class="navbody">
            <div>
                <a href="#" class="nav_logo"> <img src="/img/logoArzT.png" class="logo" alt="Logo"> <span class="logo-text">Leaders</span> </a>
                <div class="nav_list">
                    <?
                    $menu = [
                        ["/profile.php?id={$user["id"]}", "Профиль", '<i class="fa-regular fa-id-card"></i>', "Профиль"],
                        ["/inactive.php", "Неактив", '<i class="fa-solid fa-cloud-moon"></i>', "Неактив", "ITS_LEADER"],
                    ];
                    $leader = getActualLeader($user["id"]);
                    $showFractions = true;
                    if (!empty($leader)) {
                        $menu[] = ["/checklead.php?id={$leader["idlead"]}", "Профиль руководителя", '<i class="fa-solid fa-user-secret"></i>', "Профиль руководителя"];
                        if ($leader["rank"] <= 10) {
                            $menu[] = [str_replace(" ", "_", "/fractions.php?n={$leader["fractionname"]}"), "Моя фракция", '<i class="fa-solid fa-people-roof"></i>', "Моя фракция"];
                            $showFractions = false;
                        }
                    }
                    if ($showFractions) {
                        $menu[] = ["/fractions.php", "Фракции", '<i class="fa-solid fa-people-group"></i>', "Фракции", "SHOW_FRACTIONS"];
                    }
                    foreach ($menu as $v) {
                        if (!empty($v[4]) ? checkDostup($user, $v[4]) : true) { ?>
                            <a <?= preg_match("/\#$/", $v[0]) ? "" : 'href="' . (strcmp($v[0], $_SERVER['REQUEST_URI']) == 0 ? '#' : $v[0]) . '"' ?> class="nav_link <?= preg_match("/\#$/", $v[0]) ? "disabled" : "" ?><?= $_SERVER['REQUEST_URI'] == $v[0] ? 'active-nav' : '' ?>" data-bs-toggle="tooltip" data-bs-placement="right" data-bs-title="<?= $v[1] ?>"> <?= $v[2] ?> <span class="nav_name"><?= $v[3] ?></span></a>
                        <? }
                    }
                    if (checkDostup($user, "ITS_ADMIN")) { ?>
                        <hr class="m-0 ms-2">
                        <?
                        $menuadm = [
                            ["/admins.php", "Администрация", '<i class="fa-solid fa-user-tie"></i>', "Администрация"],
                            ["/leaders.php", "Руководство", '<i class="fa-solid fa-user-tie"></i>', "Руководство"],
                            ["/addleader.php", "Назначить на должность", '<i class="fa-solid fa-user-plus"></i>', "Назначить должность", "ADD_LEADER"],
                            ["/users.php", "Пользователи", '<i class="fa-solid fa-users"></i>', "Пользователи"],
                            ["/rankhistory.php", "Ранги", '<i class="fa-solid fa-list"></i>', "Ранги"],
                            ["/archive.php", "Архив руководителей", '<i class="fa-solid fa-user-minus"></i>', "Архив руководителей"],
                            ["/addinactive.php", "Одобрение неактивов", '<i class="fa-solid fa-calendar-week"></i>', "Одобрение неактивов", "CHANGE_LEADER"],
                            ["/situactions.php", "Случайные ситуации", '<i class="fa-solid fa-arrow-trend-up"></i>', "Случайные ситуации"],
                            ["/userlogs.php", "Логи действий", '<i class="fa-solid fa-bars"></i>', "Логи действий"],
                            ["/settings.php", "Настройки", '<i class="fa-solid fa-pen-to-square"></i>', "Настройки", "CHANGE_SETTINGS"]
                        ];
                        foreach ($menuadm as $v) {
                            if (!empty($v[4]) ? checkDostup($user, $v[4]) : true) { ?>
                                <a <?= preg_match("/\#$/", $v[0]) ? "" : 'href="' . (strcmp($v[0], $_SERVER['REQUEST_URI']) == 0 ? '#' : $v[0]) . '"' ?> class="nav_link <?= preg_match("/\#$/", $v[0]) ? "disabled" : "" ?><?= $_SERVER['REQUEST_URI'] == $v[0] ? 'active-nav' : '' ?>" data-bs-toggle="tooltip" data-bs-placement="right" data-bs-title="<?= $v[1] ?>"><?= $v[2] ?><span class="nav_name"><?= $v[3] ?></span></a>
                            <? }
                        }
                    }
                    ?>
                    <hr class="m-0 ms-2">
                    <a href="https://admin.arztools.tech/" target="_blank" class="nav_link" data-bs-toggle="tooltip" data-bs-placement="right" data-bs-title="Arizona Admins">
                        <i class="fa-solid fa-shield-halved"></i>
                        <span class="nav_name">Arizona Admins</span>
                    </a>
                </div>
            </div>
        </nav>
    </div>
    <script>
        const menuState = localStorage.getItem('menuState');
        
        const toggle = $("#header-toggle"),
        nav = $('#nav-bar'),
        bodypd = $('#body-pd'),
        headerpd = $('#header')


        if (menuState == "open") {
            nav.addClass('showbody');
            bodypd.addClass('body-pd');
            bodypd.addClass('first-open');
            headerpd.addClass('body-pd');
        } 
    </script>
    <? if (checkDostup($user, "CHANGE_MY_NICK")) { ?>
        <div class="modal fade" id="changenick" tabindex="-1" aria-labelledby="changenick" aria-hidden="true">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h1 class="modal-title fs-6">Изменить ник</h1>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
                    </div>
                    <div class="modal-body mx-auto">
                        <? if (daysDifference($user["lastchangenick"], date("Y-m-d H:i:s")) >= 3) { ?>
                            <div class="change-leader-form needs-validation">
                                <div class="mb-2">
                                    <label for="newnickuser" class="form-label">Ник</label>
                                    <input type="text" name="newnickuser" class="form-control" id="newnickuser" aria-labelledby="warningNick" pattern="^[A-Z][a-zA-z]+_[A-Z][a-zA-Z]+$" placeholder="Например: Amega_Seven" required value="<?= $user["nick"] ?>">
                                    <div id="warningNick" class="form-text">
                                        Изменить ник можно только раз в 3 дня.
                                    </div>
                                </div>
                                <input class="btn main-btn w-100" type="submit" onclick="changeNick()" value="Изменить">
                            </div>
                        <? } else { ?>
                            <div class="alert alert-danger d-flex align-items-center justify-content-between mx-auto w-100 mb-2" role="alert">
                                <i class="fa-solid fa-triangle-exclamation me-2"></i>
                                Со мнены ника прошло меньше 3-ёх дней! Следующая дата смены - <?= date("d.m.Y H:i:s", strtotime("+3 days", strtotime($user["lastchangenick"]))) ?> (МСК)
                            </div>
                        <? } ?>
                    </div>
                </div>
            </div>
        </div> 
        <script>
            function changeNick() {
                $.post("/api/site/change-my-nick.php", {
                    "newnickuser": $("#newnickuser").val()
                }).done(function(data) {
                    if (data.success) {
                        $('#changenick').modal('hide');
                        round_success_noti(data.msg);
                        profile();
                    } else {
                        round_error_noti(data.msg);
                    }
                }).catch(function(data) {
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                })
            }
        </script>
    <? }
    if ($user["admin"]) { ?>
        <div class="modal fade" id="changeServer" tabindex="-1" aria-labelledby="changeServer" aria-hidden="true">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h1 class="modal-title fs-6">Изменить сервер</h1>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
                    </div>
                    <div class="modal-body mx-auto">
                        <p>Текущий сервер отображения - <?= !empty($_SESSION["server"]) ? $server_names[$_SESSION["server"]]["name"] : "Не установлен" ?></p>
                        <div class="mb-2">
                            <label for="server" class="form-label">Сервер</label>
                            <select class="form-select" name="server" id="server" required>
                                <option selected disabled value="">Выберите...</option>
                                <? foreach ($server_names as $k => $v) { ?>
                                    <option value="<?= $k ?>" <?= (!empty($_SESSION["server"]) && $_SESSION["server"] == $k) ? "selected" : "" ?> <?=$v["active"] ? "" : "disabled"?>>
                                        [<?= $k ?>] <?= $v["name"] ?>
                                    </option>
                                <? } ?>
                            </select>
                            <div class="invalid-feedback">Не выбран сервер!</div>
                        </div>
                        <div class="form-check form-switch">
                            <input class="form-check-input" type="checkbox" role="switch" id="a_server_set">
                            <label class="form-check-label" for="a_server_set">Закрепиться на сервере</label>
                        </div>
                        <div class="d-grid mt-3">
                            <input class="btn main-btn w-100" type="submit" id="setServerButton" value="Изменить">
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <script>
            $('#setServerButton').click(function () {
                const selectedServer = $("#server").val();
                const setPersistent = $("#a_server_set").is(':checked');

                if (!selectedServer) {
                    round_error_noti("Выберите сервер из списка!");
                    return;
                }

                $.post("/api/site/set-server.php", {
                    server: selectedServer,
                    set: setPersistent
                }).done(function (data) {
                    if (data.success) {
                        round_success_noti(data.msg);
                        location.reload();
                    } else {
                        round_error_noti(data.msg);
                    }
                }).fail(function (data) {
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                });
            });
        </script>
    <? }
}

function footer()
{ ?>
    <script src="/assets/bootstrap/js/bootstrap.bundle.js"></script>
    <script src="/assets/notifications/lobibox.min.js"></script>
    <script src="/assets/script.js?2025-06-25"></script>
<? }

function head($page = "")
{ ?>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta content="true" name="HandheldFriendly" />
    <meta content="width" name="MobileOptimized" />
    <meta content="yes" name="apple-mobile-web-app-capable" />
    
    <script src="/assets/js/pace.min.js"></script>
    <style>.pace{-webkit-pointer-events:none;pointer-events:none;-webkit-user-select:none;-moz-user-select:none;user-select:none}.pace-inactive{display:none}.pace .pace-progress{background:#29d;position:fixed;z-index:2000;top:0;right:100%;width:100%;height:2px}</style>

    <link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Inter:300,400,500,600,700">
    <link href="/assets/bootstrap/css/bootstrap.min.css" rel="stylesheet">
    <link href="/assets/icons/css/fontawesome.css" rel="stylesheet">
    <link href="/assets/icons/css/brands.css" rel="stylesheet">
    <link href="/assets/icons/css/solid.css" rel="stylesheet">
    <link href="/assets/style.css?2025-04-25v3" rel="stylesheet">
    <script src="/assets/js/jquery.js"></script>
    <link rel="shortcut icon" href="/img/logoArzT.png" type="image/png">
    <link href="/assets/notifications/lobibox.min.css" rel="stylesheet">
    <title><?= !empty($page) ? "{$page} - " : "" ?>Arizona Leaders</title>
<? }
?>
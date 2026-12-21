<?php 
    session_start();
    require_once("assets/assets.php");
    require_once("assets/functions.php");
    require_once("../connection.php");

    $auth = authuser();
    if (!$auth["auth"]) {
        header("Location: /");
        exit;
    }

    $user = $auth["user"];
    if (!checkDostup($user, "CHANGE_SETTINGS")) {
        header("Location: /profile.php?id={$user["id"]}");
        exit;
    }

    $server_names = getFormatedServerList();
?>
<!DOCTYPE html>
<html data-tag="html" data-bs-theme="dark">
    <head>
        <? head("Настройки ролей и сфер"); ?>
        <link rel="stylesheet" href="/assets/multiselect/bootstrap-multiselect.min.css" type="text/css"/>
        <script type="text/javascript" src="/assets/multiselect/bootstrap-multiselect.min.js"></script>
    </head>
    <body id="body-pd">
        <? headerBlock($user); ?>
        <div class="height-100">
            <div class="mx-auto container-md cont-padding-top" style="position: relative; height: 100vh;">
                <h2 class="mb-3 text-center">Настройки ролей и сфер <?= (!empty($_SESSION["server"]) and $user["admin"]) ? " сервера {$server_names[$_SESSION["server"]]["name"]}[{$_SESSION["server"]}]" : ""?></h2>
                <div id="content" class="pt-3"></div>
                <div class="modal fade" id="changeSphere" tabindex="-1">
                    <div class="modal-dialog modal-dialog-centered">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title"><i class="bi bi-pencil-square me-2"></i>Создание / Редактирование сферы</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">
                                <form id="changeSphereForm"></form>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="modal fade" id="changeRole" tabindex="-1">
                    <div class="modal-dialog modal-dialog-centered">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title"><i class="bi bi-pencil-square me-2"></i>Создание / Редактирование роли</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">
                                <form id="changeRoleForm"></form>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="modal fade" id="deleteRole" tabindex="-1">
                    <div class="modal-dialog modal-dialog-centered">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title"><i class="bi bi-pencil-square me-2"></i>Удалить роль</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body text-center">
                                <input type="hidden" value="" id="deleteRole-id">
                                Вы дейстивительно хотите удалить роль: <span id="roledelete-name"></span>
                                <br>
                                Роль будет снята у всех игроков, которые ее имеют.
                                <button id="roledelete-confirmbutton" class="btn btn-danger w-100 mt-2">Удалить</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="modal fade" id="deleteSphere" tabindex="-1">
                    <div class="modal-dialog modal-dialog-centered">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title"><i class="bi bi-pencil-square me-2"></i>Удалить сферу</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">
                                <input type="hidden" value="" id="spheredelete-id">
                                Вы дейстивительно хотите удалить сферу: <span id="spheredelete-name"></span>
                                <br>
                                Сфера будет снята у всех игроков, которые ее имеют. Если игрок больше не будет иметь сфер - у него будут сброшены роли.
                                <button id="spheredelete-confirmbutton" class="btn btn-danger w-100 mt-2">Удалить</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <script>
            settings();
            function settings() {
                $("#content").empty();
                $("#content").append('<?= $loadSpinner ?>');
                $.post(`/load/settings.php`).done(function(data) {
                    $("#content").empty();
                    $("#content").append(data);
                }).catch(function(data){
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                })
            }
        </script>
        <? footer(); ?>
        <script src="/assets/filter.js"></script>
    </body>
</html>
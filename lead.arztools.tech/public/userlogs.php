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
    if (!checkDostup($user, "ITS_ADMIN")) {
        header("Location: /profile.php?id={$user["id"]}");
        exit;
    }

    $server_names = getFormatedServerList();
?>
<!DOCTYPE html>
<html data-tag="html" data-bs-theme="dark">
    <head>
        <? head("Логи действий"); ?>
    </head>
    <body id="body-pd">
        <? headerBlock($user); ?>
        <div class="height-100">
            <div class="container-md cont-padding-top lg-cont mx-auto">
                <h2 class="mb-5 text-center">Лог действий <?= (!empty($_SESSION["server"]) and $user["admin"]) ? " сервера {$server_names[$_SESSION["server"]]["name"]}[{$_SESSION["server"]}]" : ""?></h2>
                <div class="rank-search mb-3">
                    <input type="date" class="form-control me-2" name="date" id="date" required>
                    <input type="text" class="form-control me-2" name="nick" id="nick" placeholder="Никнейм">
                    <button type="submit" class="btn main-btn" onclick="logs($('#nick').val(),$('#date').val())">Поиск</button>
                </div>
                <div id="content">
                </div>
            </div>
        </div>
        <script>
            $("#date").change(function(e) {$(this).removeClass("is-invalid")})
            function logs(nick = "", date = "") {
                if (date == "") {
                    $('#date').addClass("is-invalid");
                    round_error_noti(`Дата не может быть пустой!`);
                    return;
                }
                $("#content").empty();
                $("#content").append('<?= $loadSpinner ?>');
                $.post(`/load/userlogs.php?nick=${nick}&date=${date}`).done(function(data) {
                    $("#content").empty();
                    $("#content").append(data);
                }).catch(function(data){
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                })
            }
        </script>
        <? footer(); ?>
    </body>
</html>
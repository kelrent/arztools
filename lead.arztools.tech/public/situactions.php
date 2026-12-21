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
        <? head("Контроль случайных ситуаций"); ?>
        <script src="/assets/js/chart.js"></script>
    </head>
    <body id="body-pd">
        <? headerBlock($user); ?>
        <div class="height-100">
            <div class="mx-auto container-md cont-padding-top" style="position: relative; height: 100vh;">
                <h2 class="mb-4 text-center">Контроль случайных ситуаций <?= (!empty($_SESSION["server"]) and $user["admin"]) ? " сервера {$server_names[$_SESSION["server"]]["name"]}[{$_SESSION["server"]}]" : ""?></h2>
                <div id="content"></div>
            </div>
        </div>
        <script>
            let lastdate;
            
            function situations(date = "") {
                window.history.pushState({ date }, null, `/situactions.php${date ? "?date=" + date : ""}`);

                $("#content").empty();
                $("#content").append('<?= $loadSpinner ?>');

                $.post(`/load/situactions.php?date=${date}`)
                .done(function(data) {
                    $("#content").empty();
                    $("#content").append(data);
                })
                .catch(function(data) {
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                });
                lastdate = date;
            }

            window.addEventListener('popstate', function(event) {
                if (lastdate !== "") situations();
            });

            situations(<?= !empty($_GET["date"]) ? "'".$_GET["date"]."'"  : ""?>);
        </script>
        <? footer(); ?>
        <script src="/assets/filter.js"></script>
    </body>
</html>
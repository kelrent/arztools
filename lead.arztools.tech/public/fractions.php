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
    if (!checkDostup($user, "SHOW_FRACTIONS")) {
        header("Location: /profile.php?id={$user["id"]}");
        exit;
    }

    $server_names = getFormatedServerList();
?>
<!DOCTYPE html>
<html data-tag="html" data-bs-theme="dark">
    <head>
        <? head("Фракции"); ?>
        <script src="/assets/js/chart.js"></script>
    </head>
    <body id="body-pd">
        <? headerBlock($user); ?>
        <div class="height-100">
            <div class="container-md mx-auto cont-padding-top" style="position: relative; height: 100vh;">
                <h2 class="mb-3 text-center">Фракции <?= (!empty($_SESSION["server"]) and $user["admin"]) ? " сервера {$server_names[$_SESSION["server"]]["name"]}[{$_SESSION["server"]}]" : ""?></h2>
                <div id="content" class="pt-3">
                </div>
            </div>
        </div>
        <script>

            let lastfrac;
            
            function fractions(frac = "") {
                let uri = "/fractions.php";
                if (frac) {
                    uri += `?n=${frac}`;
                }
                
                window.history.pushState(null, null, uri);

                $("#content").empty();
                $("#content").append('<?= $loadSpinner ?>');

                $.post(`/load${uri}`).done(function(data) {
                    $("#content").empty();
                    $("#content").append(data);
                }).catch(function(data){
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                })
                lastfrac = frac;
            }

            /*window.addEventListener('popstate', function(event) {
                if (lastfrac !== "") fractions();
            });*/

            fractions(<?= !empty($_GET["n"]) ? "'".$_GET["n"]."'"  : ""?>);
        </script>
        <? footer(); ?>
        <script src="/assets/filter.js"></script>
    </body>
</html>
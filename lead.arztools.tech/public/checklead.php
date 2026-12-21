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
    if (!checkDostup($user, "SHOW_LEADER") and !checkDostup($user, "ITS_LEADER")) {
        header("Location: /profile.php?id={$user["id"]}");
        exit;
    }
    $leaderid = $_GET["id"];
?>
<!DOCTYPE html>
    <html data-tag="html" data-bs-theme="dark">
        <head>
            <? head("Профиль руководителя"); ?>
        </head>
    <body id="body-pd">
        <? headerBlock($user); ?>
        <div id="content"></div>
        <script>
            getLeader();
            function getLeader() {
                $("#content").empty();
                $("#content").append('<?= $loadSpinner ?>');
                $.post(`/load/checklead.php?id=<?=$leaderid?>`).done(function(data) {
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
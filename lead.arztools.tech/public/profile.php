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
    if (empty($_GET["id"]) or (!checkDostup($user, "ITS_ADMIN") and $user["id"] != $_GET["id"])) {
        header("Location: /profile.php?id={$user["id"]}");
        exit;
    }
    
    $profileid = $_GET["id"];
?>
<!DOCTYPE html>
    <html data-tag="html" data-bs-theme="dark">
        <head>
            <? head("Профиль"); ?>
            <link rel="stylesheet" href="/assets/multiselect/bootstrap-multiselect.min.css" type="text/css"/>
            <script type="text/javascript" src="/assets/multiselect/bootstrap-multiselect.min.js"></script>
        </head>
    <body id="body-pd">
        <? headerBlock($user); ?>
        <div id="content"></div>
        <script>
            profile();
            function profile() {
                $("#content").empty();
                $("#content").append('<?= $loadSpinner ?>');
                $.post(`/load/profile.php?id=<?=$profileid?>`).done(function(data) {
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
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
?>
<!DOCTYPE html>
<html data-tag="html" data-bs-theme="dark">
    <head>
        <? head("Пользователи"); ?>
    </head>
    <body id="body-pd">
        <? headerBlock($user); ?>
        <div class="height-100">
            <div class="container py-5">
                <h2 class="mb-5 text-center">Пользователи</h2>
                <div class="d-flex mb-3" id="searchusers">
                    <select name="option" id="option" class="form-control me-2" style="max-width: 125px;">
                        <option value="NON" selected>Без доступа</option>
                        <option value="ALL">Все</option>
                    </select>
                    <input type="text" class="form-control me-2" name="nick" id="nick" placeholder="Discord ID/VK ID/Никнейм" require>
                    <button type="submit" class="btn main-btn" onclick="users($('#nick').val(), 1, $('#option').val())">Поиск</button>
                </div>
                <div id="content" class="row">
                </div>
            </div>
        </div>
        <script>
            users()
            function users(nick = "", page = 1, load = "NON") {
                $("#content").empty();
                $("#content").append('<?= $loadSpinner ?>');
                $.post(`/load/users.php?nick=${nick}&page=${page}&load=${load}`).done(function(data) {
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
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
        <? head("Администрация"); ?>
    </head>
    <body id="body-pd">
        <? headerBlock($user); ?>
        <div class="height-100">
            <div class="container-lg cont-padding-top mx-auto">
                <h2 class="mb-5 text-center">Администрация<?= (!empty($_SESSION["server"]) and $user["admin"]) ? " сервера {$server_names[$_SESSION["server"]]["name"]}[{$_SESSION["server"]}]" : ""?></h2>
                <div class="rank-search mb-1 search-users">
                    <div></div>
                    <input type="text" id="filterInput" onkeyup="filter()" class="form-control me-2 setwidthlong" name="nick" id="nick" placeholder="Поиск по нику..." require>
                </div>
                <div class="table-fix"><div id="content"></div></div>
            </div>
        </div>
        <script>
            function filter() {
                let filter = $("#filterInput").val().toUpperCase();
                let table = $("#filterTable");
                
                if (table.length) {
                    table.find("tr").each(function() {
                        let td = $(this).find("td");
                        if (td.length) {
                            let txtValue = td.text(); 
                            txtValue.toUpperCase().indexOf(filter) > -1 ? $(this).show() : $(this).hide();
                        }
                    });
                }
            }

            $("#content").empty();
            $("#content").append('<?= $loadSpinner ?>');
            $.post(`/load/admins.php`).done(function(data) {
                $("#content").empty();
                $("#content").append(data);
            }).catch(function(data){
                round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
            })
        </script>
        <? footer(); ?>
        <script src="/assets/filter.js"></script>
    </body>
</html>
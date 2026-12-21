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
    if (!checkDostup($user, "SHOW_LEADER")) {
        header("Location: /profile.php?id={$user["id"]}");
        exit;
    }

    $canAddLeader = checkDostup($user, "ADD_LEADER");
    $spheres = [];
    if (!empty($_SESSION["server"])) { 
        $spheres = getAllSpheres($_SESSION["server"]);
    }
?>
<!DOCTYPE html>
<html data-tag="html" data-bs-theme="dark">
    <head>
        <? head("Руководители"); ?>
    </head>
    <body id="body-pd">
        <? headerBlock($user); ?>
        <div class="height-100 pt-3">
            <div class="btn-add-ruk mb-3">
                <div class="btn-add-icon">
                    <i class="fa-solid fa-plus"></i>
                </div>
                <span>Добавить руководителя</span>
            </div>
            <div class="d-flex justify-content-between flex-wrap">
                <h4 class="m-0 mb-2">Список руководителей</h4>
                <div class="d-flex align-items-center mb-2">
                    <select name="rank" id="rank" class="form-control me-1" style="min-width: 50px;">
                        <option value="ALL" selected>Все</option>
                        <? foreach($doljnost as $k => $v) { ?> 
                            <option value="<?=$k?>"><?=$v?></option>   
                        <?}?>
                    </select>
                    <select name="spheres" id="spheres" class="form-control me-1" style="width: 65px;">
                        <option value="ALL">Все</option>
                        <option value="ME" selected>Моя</option>
                        <?
                            foreach($spheres as $v) {?>
                                <option value="<?=$v["idsphere"]?>"><?=$v["bff"]?></option>
                            <?}
                        ?>
                    </select>
                    <input type="text" id="filterInput" onkeyup="filter()" class="form-control" style="min-width: 150px;" name="nick" id="nick" placeholder="Поиск по нику..." require>
                </div>
            </div>
            <div class="new-table-leader-main mt-2">
                <div class="table-fix" id="content"></div>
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
                            let txtValue = td.find(".leader-name-in-list div").text().toUpperCase();                            
                            txtValue.indexOf(filter) > -1 ? $(this).show() : $(this).hide();
                        }
                    });
                }
            }
            loadLeader();
            function loadLeader(sphere = "ME", rank = "ALL") {
                $("#content").empty();
                $("#content").append('<?= $loadSpinner ?>');
                $.post(`/load/leaders.php?sphere=${sphere}&rank=${rank}`).done(function(data) {
                    $("#content").empty();
                    $("#content").append(data);
                }).catch(function(data){
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                })
            }
            $("#spheres").on("change", function (e) {
                loadLeader(e.target.value, $("#rank").val());
            })
            $("#rank").on("change", function (e) {
                loadLeader($("#spheres").val(), e.target.value);
            })
            $(".btn-add-ruk").on("click", function (e) {
                <? if ($canAddLeader) { ?>
                    location.href=`/addleader.php`
                <? } else { ?>
                    round_error_noti(`Недостаточно прав!`);
                <? } ?>
            })
        </script>
        <? footer(); ?>
        <script src="/assets/filter.js"></script>
    </body>
</html>
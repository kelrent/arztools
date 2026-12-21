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

    $server_names = getFormatedServerList();
    $allfracs = getAllFractions(($user["admin"] ? 0 : $user["projectType"]));
?>
<!DOCTYPE html>
<html data-tag="html" data-bs-theme="dark">
    <head>
        <? head("Архив руководителей"); ?>
    </head>
    <body id="body-pd">
        <? headerBlock($user); ?>
        <div class="height-100">
            <div class="container-md cont-padding-top lg-cont mx-auto">
                <h2 class="mb-5 text-center">Архив руководителей<?= (!empty($_SESSION["server"]) and $user["admin"]) ? " сервера {$server_names[$_SESSION["server"]]["name"]}[{$_SESSION["server"]}]" : ""?></h2>
                <div class="rank-search mb-3">
                    <select name="fraction" id="fraction" class="form-control me-2 w-25">
                        <option value="">Все фракции</option>
                        <?
                            foreach($allfracs as $k=>$v) {
                                if ($k == "Аризона" || $k == "Родина") { ?>
                                    <option disabled style="color: white;"><?=$k?></option>
                                    <? foreach($v as $frac) { ?>
                                        <option value="<?=$frac["idfrac"]?>">...<?=$frac["fullname"]?></option>
                                    <? }
                                } else {?>
                                    <option value="<?=$v["idfrac"]?>"><?=$v["fullname"]?></option>
                                <?}
                            }
                        ?>
                    </select>
                    <input type="text" class="form-control me-2" name="nick" id="nick" placeholder="Discord ID/VK ID/Никнейм">
                    <button type="submit" class="btn main-btn" onclick='archive($("#nick").val(), 1,$("#fraction").val())'>Поиск</button>
                </div>
                <div id="content">
                </div>
            </div>
        </div>
        <? footer(); ?>
        <script>
            archive();
            function archive(nick = "", page = 1, fraction = "") {
                $("#content").empty();
                $("#content").append('<?= $loadSpinner ?>');
                $.post(`/load/archive.php?page=${page}&nick=${nick}&fraction=${fraction}`).done(function(data) {
                    $("#content").empty();
                    $("#content").append(data);
                }).catch(function(data){
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                })
            }
        </script>
    </body>
</html>
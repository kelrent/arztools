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
    $allfracs = getAllFractions(($user["admin"] ? 0 : $user["projectType"]));
?>
<!DOCTYPE html>
<html data-tag="html" data-bs-theme="dark">
    <head>
        <? head("История рангов"); ?>
    </head>
    <body id="body-pd">
        <? headerBlock($user); ?>
        <div class="height-100">
            <div class="container-md cont-padding-top lg-cont mx-auto">
                <h2 class="mb-5 text-center">История изменения рангов</h2>
                <div class="rank-search rankhistory-search mb-3">
                    <select name="fraction" id="fraction" class="form-control me-2">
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
                    <select name="type" id="type" class="form-control me-2">
                        <option value="" selected>Все логи</option>
                        <?
                            foreach($typerank as $k => $v) {?>
                                <option><?=$v?></option>
                            <?}
                        ?>
                    </select>
                    <select name="option" id="option" class="form-control me-2">
                        <option value="">Поиск всех</option>
                        <option value="on_lead">Поиск от руководителя</option>
                        <option value="on_player">Поиск от игрока</option>
                    </select>
                    <input type="text" class="form-control me-2" name="nick" id="nick" placeholder="Никнейм">
                    <button type="submit" class="btn main-btn" onclick="ranks($('#nick').val(),1,$('#fraction').val(), $('#type').val(), $('#option').val())">Поиск</button>
                </div>
                <div id="content">
                </div>
            </div>
        </div>
        <script>
            ranks();
            function ranks(nick = "", page = 1, fraction = "", type = "", option = "") {
                $("#content").empty();
                $("#content").append('<?= $loadSpinner ?>');
                $.post(`/load/ranks.php?nick=${nick}&page=${page}&fraction=${fraction}&type=${type}&option=${option}`).done(function(data) {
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
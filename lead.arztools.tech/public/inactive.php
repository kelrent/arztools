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
    if (!checkDostup($user, "ITS_LEADER")) {
        header("Location: /profile.php?id={$user["id"]}");
        exit;
    }

    $nowdate = date("Y-m-d");
    $error = "";
    $iduser = $user["id"];
    $queryLeader = $DB->prepare("SELECT * FROM leaders LEFT JOIN fractions ON vidfrac = idfrac WHERE `iduser` = ? and `active` = '1'");
    $queryLeader->execute([$iduser]);
    $leader = $queryLeader->fetch();

    if (!empty($leader)) {
        $idlead = $leader["idlead"];
        $queryInactive = $DB->prepare("SELECT * FROM inactives WHERE `status` <= '1' AND `idlead` = ? AND `lastinactive` > ?");
        $queryInactive->execute([$idlead, $nowdate]);
        $inactive = $queryInactive->fetch();
    }

    $server_names = getFormatedServerList();
?>
<!DOCTYPE html>
<html data-tag="html" data-bs-theme="dark">
    <head>
        <? head("Взять неактив"); ?>
    </head>
    <body id="body-pd">
        <? headerBlock($user); ?>
        <div class="height-100">
            <div class="container-md cont-padding-top md-cont mx-auto">
                <h2 class="mb-5 text-center">Взять неактив</h2>
                <div id="content">
                    <div class="d-flex flex-wrap align-items-center justify-content-around">
                        <div class="card mb-3">
                            <div class="card-body">
                                <form class="needs-validation change-form" id="inactive-form" novalidate method="POST">
                                    <?
                                    $dis = (empty($leader) or !empty($inactive)) ? "disabled" : "";
                                    
                                    if (!empty($inactive)) {
                                        if ($inactive["status"] == 0) {?>
                                        <div class="alert alert-warning d-flex align-items-center justify-content-center" role="alert">
                                            <i class="fa-solid fa-clock  me-2"></i>                                            
                                            <div>У вас уже есть заявка на неактив!</div>
                                        </div>
                                        <? } else { ?>
                                            <div class="alert alert-success d-flex align-items-center justify-content-center" role="alert">
                                                <i class="fa-solid fa-circle-check me-2"></i>                                            
                                                <div>У вас действует неактив!</div>
                                            </div>
                                        <? }
                                    } 
                                    if (!empty($leader)) { ?>
                                        <div class="alert alert-dark text-center p-2">
                                            Запонить неактив как: <?= $leader["rank"] < 11 ? $leader["rank"] : ""?> <?= $leader["fullname"]?> [<?=$server_names[$leader["serverLeader"]]["name"]?>]
                                        </div>
                                    <?} else { ?>
                                        <div class="alert alert-danger d-flex align-items-center justify-content-center" role="alert">
                                            <i class="fa-solid fa-triangle-exclamation me-2"></i>
                                            <div>Вы не руководитель!</div>
                                        </div>
                                    <?}?>
                                    <div class="mb-2">
                                        <label for="firstdate" class="form-label">Дата начала</label>
                                        <input type="date" class="form-control" name="firstdate" id="firstdate" value="<?=date("Y-m-d")?>" required <?=$dis?>>
                                        <div class="invalid-feedback">
                                            Не указана дата!
                                        </div>
                                    </div>
                                    <div class="mb-2">
                                        <label for="lastdate" class="form-label">Дата окончания</label>
                                        <input type="date" class="form-control" name="lastdate" id="lastdate" value="<?=date("Y-m-d")?>" required <?=$dis?>>
                                        <div class="invalid-feedback">
                                            Не указана дата!
                                        </div>
                                    </div>
                                    <div class="mb-2">
                                        <label for="reason" class="form-label">Причина</label>
                                        <input type="text" class="form-control" name="reason" id="reason" placeholder="Например: заболел" required <?=$dis?>>
                                        <div class="invalid-feedback">
                                            Не указана причина!
                                        </div>
                                    </div>
                                    <div class="mb-2">
                                        <label for="inactiveurl" class="form-label">Ссылка на заявление на форуме</label>
                                        <input type="url" class="form-control" name="inactiveurl" id="inactiveurl" placeholder="Например: https://forum.arizona-rp.com/threads/123123/post-123123" <?=$dis?>>
                                        <div class="invalid-feedback">
                                            Не указана ссылка!
                                        </div>
                                    </div>
                                    <button class="btn main-btn w-100" type="submit"<?=$dis?>>Сохранить</button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <? footer(); ?>
        <script src="/assets/check.js"></script>
        <script>
            $("#inactive-form").on("submit", function(e) {
                event.preventDefault();
                event.stopPropagation();
                $("#inactive-form").addClass('was-validated');
                if ($("#inactive-form")[0].checkValidity()) {
                    let fdate = $("#firstdate").val();
                    let ldate = $("#lastdate").val();
                    let reason = $("#reason").val();
                    let url = $("#inactiveurl").val();
                    $("#inactive-form").find('button[type="submit"]').attr("disabled", "");
                    $("#inactive-form").find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
                    $.post("/api/site/take-inactive.php", {
                        "firstdate": fdate,
                        "lastdate": ldate,
                        "reason": reason,
                        "inactiveurl": url
                    }).done(function(data) {
                        if (data.success) {
                            round_success_noti(data.msg);
                            setTimeout(() => location.href=`/inactive.php`, 1000);
                        } else {                            
                            round_error_noti(data.msg);
                            $("#inactive-form").find('button[type="submit"]').removeAttr("disabled").empty().append("Сохранить");
                        }
                    }).catch(function(data){
                        round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                        $("#inactive-form").find('button[type="submit"]').removeAttr("disabled").empty().append("Сохранить");
                    });
                }
            });
        </script>
    </body>
</html>
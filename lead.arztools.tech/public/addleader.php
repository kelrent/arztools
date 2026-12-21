<?php 
    if (strpos($_SERVER["REQUEST_URI"], "iduser=")) {
        header("Location: /addleader.php?discord=" . $_GET["iduser"]);
    }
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
    if (!checkDostup($user, "ADD_LEADER")) {
        header("Location: /profile.php?id={$user["id"]}");
        exit;
    }

    $server_names = getFormatedServerList();
?>
<!DOCTYPE html>
<html data-tag="html" data-bs-theme="dark">
    <head>
        <? head("Назначить на должность"); ?>
    </head>
    <body id="body-pd">
        <? headerBlock($user); ?>
        <div class="height-100">
            <div class="container-md cont-padding-top md-cont">
                <h2 class="mb-5 text-center">Назначить на должность</h2>
                <div id="content" class="pt-5">
                    <? if (!empty($_SESSION["server"])) { ?>
                    <div class="d-flex flex-wrap align-items-center justify-content-around addleader-card mx-auto">
                        <div class="card mb-3 w-100">
                            <div class="card-header text-center">
                                Назначить на должность
                            </div>
                            <div class="card-body">
                                <?= $user["admin"] ? "<div class='alert alert-dark text-center p-2'>Сервер {$server_names[$_SESSION["server"]]["name"]}[{$_SESSION["server"]}]</div>" : "" ?>
                                <div id="addleader-wrap">
                                    <form class="needs-validation change-form add-leader" id="form-check-reg" novalidate>
                                        <div class="mb-2">
                                            <label for="discord" class="form-label">
                                                ID Discord 
                                                <i class="fa-solid fa-question-circle" style="cursor: pointer;" data-bs-toggle="tooltip" data-bs-placement="top" title="Как получить Discord ID?" onclick="window.open('https://support.discord.com/hc/ru/articles/206346498-%D0%93%D0%B4%D0%B5-%D0%BC%D0%BD%D0%B5-%D0%BD%D0%B0%D0%B9%D1%82%D0%B8-ID-%D0%BF%D0%BE%D0%BB%D1%8C%D0%B7%D0%BE%D0%B2%D0%B0%D1%82%D0%B5%D0%BB%D1%8F-%D1%81%D0%B5%D1%80%D0%B2%D0%B5%D1%80%D0%B0-%D1%81%D0%BE%D0%BE%D0%B1%D1%89%D0%B5%D0%BD%D0%B8%D1%8F', '_blank')"></i>
                                            </label>
                                            <input type="text" class="form-control" name="discord" id="discord" required placeholder="Пример: 945333827025371147" pattern="^\d+$">
                                            <div class="invalid-feedback">
                                                Неверно указан Discord ID!
                                            </div>
                                        </div>
                                        <div class="mb-2">
                                            <label for="vk" class="form-label">Ссылка на страницу в VK</label>
                                            <input type="text" class="form-control" name="vk" id="vk" required placeholder="Пример: https://vk.ru/cosui" pattern="^(?:\d+|https:\/\/vk\.ru\/[a-zA-Z0-9_]+)$">
                                            <div class="invalid-feedback">
                                                Неверно указан VK! (.ru обязательно)
                                            </div>
                                        </div>
                                        <button class="btn main-btn w-100" type="submit">Проверить</button>
                                    </form>
                                    <div id="answer-wrap"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <? } else { ?>
                        <div class="text-center py-5">
                            <h3>Не выбран сервер отображения!</h3>
                            <a class="btn main-btn" data-bs-toggle="modal" data-bs-target="#changeServer"><i class="fa-solid fa-globe"></i> Выбрать сервер</a>
                        </div>
                    <? } ?>
                </div>
            </div>
        </div>
        <? footer(); ?>
        <script>
            
            if (window.location.href.indexOf('idds=') != -1 && window.location.href.indexOf('idvk=') != -1) {
                const urlParts = window.location.href.split('?');
                const queryString = urlParts[1];
               
                const params = new URLSearchParams(queryString);

                const idds = params.get('idds');
                const idvk = params.get('idvk');
                checkReg(idds, idvk)
                window.history.pushState(null, null, "/addleader.php"); 
            }
            $("#form-check-reg").on("submit", function(e) {
                e.preventDefault();
                e.stopPropagation();
                $("#form-check-reg").addClass('was-validated');
                if ($("#form-check-reg")[0].checkValidity()) {
                    let idvk = $("#vk").val();
                    let idds = $("#discord").val();
                    checkReg(idds, idvk);
                }
            });
            function checkReg(idds, idvk) {
                $("#form-check-reg").find('button[type="submit"]').attr("disabled", "");
                $("#form-check-reg").find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
                $.post("/api/site/check-free-user.php", {
                    "idvk": idvk,
                    "idds": idds
                }).done(function(data) {
                    if (data.success) {
                        $("#vk").val(data.vkid);
                        $("#discord").val(data.idds);
                        $("#form-check-reg").css("display", "none");
                        $("#answer-wrap").append(data.msg);
                        $("#success-user").click(function(e) {
                            $.post("/api/site/form-for-leader.php", {"iduser": $("#idUser").val()}).done(function(data) {
                                $("#answer-wrap").empty();
                                $("#answer-wrap").append(data);
                                $("#form-leader-add").on("submit", function(ev) {
                                    ev.preventDefault();
                                    ev.stopPropagation();
                                    $("#form-leader-add").addClass('was-validated');
                                    if ($("#form-leader-add")[0].checkValidity()) {
                                        $("#form-leader-add").find('button[type="submit"]').attr("disabled", "");
                                        $("#form-leader-add").find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
                                        let nick = $("#NickName").val();
                                        let idvk = $("#vk").val();
                                        let idds = $("#discord").val();
                                        let idacc = $("#idacc").val();
                                        let rank = $("#rank").val();
                                        let fraction = $("#fraction").val();
                                        let reason = $("#reason").val();
                                        let postdate = $("#postdate").val();
                                        $.post("/api/site/add-new-leader.php", {
                                            "nick": nick,
                                            "idds": idds,
                                            "idvk": idvk,
                                            "idacc": idacc,
                                            "rank": rank,
                                            "fraction": fraction,
                                            "reason": reason,
                                            "postdate": postdate
                                        }).done(function(data) {
                                            if (data.success) {
                                                round_success_noti(data.msg);
                                                setTimeout(() => location.href=`/checklead.php?id=${data.leaderID}`, 1000);
                                            } else {
                                                round_error_noti(data.msg);
                                            }
                                        }).catch(function(data){
                                            round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                                        })
                                        $("#form-leader-add").find('button[type="submit"]').removeAttr("disabled").empty().append('Сохранить');
                                    }
                                })
                            }).catch(function(data){
                                round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                            });
                        });
                    } else {
                        returnToFormInfo();
                        round_error_noti(data.msg);
                    }
                }).catch(function(data){
                    returnToFormInfo();
                    round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                });
            }
            function returnToFormInfo() {
                $("#answer-wrap").empty();
                $("#form-check-reg").css("display", "block");
                $("#form-check-reg").find('button[type="submit"]').removeAttr("disabled").empty().append("Проверить");
            }
        </script>
    </body>
</html>
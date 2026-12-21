<?
    session_start();
    require_once("../assets/functions.php");
    require_once("../../connection.php");

    $auth = authuser();
    if (!$auth["auth"]) {
        header("Location: /");
        exit;
    }

    $user = $auth["user"];
    if (!checkDostup($user, "CHANGE_SETTINGS")) {
        exit;
    }
    if (empty($_SESSION["server"])) { ?>
        <div class="text-center py-5">
            <h3>Не выбран сервер отображения!</h3>
            <a class="btn main-btn" data-bs-toggle="modal" data-bs-target="#changeServer"><i class="fa-solid fa-globe"></i> Выбрать сервер</a>
        </div>
    <? 
        exit;
    }
    $server = $_SESSION["server"];

    $serverInfo = getInfoAboutServer($server);

    $query = $DB->prepare("SELECT * FROM roles WHERE idServer = ? ORDER BY stage");
    $query->execute([$server]);
    $roles = $query->fetchAll();
    $query = $DB->prepare("SELECT * FROM spheres WHERE idServer = ?");
    $query->execute([$server]);
    $spheres = $query->fetchAll();
?>

<div class="row">
    <div class="col-lg-6 mb-4">
        <div class="settings-card card">
            <div class="card-header">
                <h5><i class="fa-solid fa-id-badge me-2"></i></i>Управление ролями</h5>
            </div>
            <div class="card-body">
                <p class="text-muted small">Создавайте должности для администраторов и привязывайте их к сферам ответственности.</p>
                <div class="d-grid">
                    <button class="btn main-btn" onclick="addRole()" type="button"><i class="fa-solid fa-plus"></i> Создать новую роль</button>
                </div>
                <hr>
                <? if (!empty($roles)) { ?>
                    <ul class="list-group">
                        <? foreach($roles as $v) { ?>
                            <li class="list-group-item d-flex justify-content-between align-items-center">
                                <div class="text-nowrap" style="text-overflow: ellipsis;overflow:hidden;">
                                    <span class="fw-bold name-role" style="text-overflow: ellipsis;overflow:hidden;"><?=$v["rolename"]?> (<?=$v["stage"]?>)</span>
                                    <div class="my-1 d-flex flex-wrap">
                                        <? foreach(get_spheres($v["spheresForRole"]) as $sphere) { ?>
                                            <span class="badge bg-secondary mt-1 me-1"><?=$sphere["bff"]?></span>
                                        <? } ?>
                                    </div>
                                </div>
                                <div class="d-flex gap-2">
                                    <button class="action-btn-sm" onclick='changeRole(<?=$v["idrole"]?>)' title="Редактировать"><i class="fa-solid fa-pencil"></i></button>
                                    <button data-roleid="<?=$v["idrole"]?>" class="action-btn-sm btn-danger deleteRoleButton" title="Удалить"><i class="fa-solid fa-trash"></i></button>
                                </div>
                            </li>
                        <? } ?>
                    </ul>
                <? } else { ?>
                    <div class="profile-empty py-1">
                        <img src="/img/oc-error.svg">
                        <p>Роли отсутствуют</p>
                    </div>
                <? } ?>
            </div>
        </div>
    </div>
    
    <!--<div class="col-lg-6 mb-4">
        <div class="settings-card card">
            <div class="card-header">
                <h5><i class="fa-solid fa-diagram-project me-2"></i>Управление сферами</h5>
            </div>
            <div class="card-body">
                <p class="text-muted small">Сферы используются для группировки фракций (например, государственные, нелегальные).</p>
                <div class="d-grid">
                    <button class="btn main-btn" type="button"><i class="fa-solid fa-plus"></i> Создать новую роль</button>
                </div>
                <hr>
                <? if (!empty($spheres)) { ?>
                    <ul class="list-group">
                        <? foreach($spheres as $v) { ?>
                            <li class="list-group-item d-flex justify-content-between align-items-center">
                                <span class="text-nowrap name-sphere" style="text-overflow: ellipsis;overflow:hidden;"><?=!empty($v["iconSphere"]) ? "<i class='fa-solid {$v["iconSphere"]} me-2' style='color: {$v["colorSphere"]};'></i>" : ""?><?=$v["namesphere"]?></span>
                                <div class="d-flex gap-2">
                                    <button class="action-btn-sm" onclick='changeSphere(<?=$v["idsphere"]?>)' title="Редактировать"><i class="fa-solid fa-pencil"></i></button>
                                    <button class="action-btn-sm btn-danger" onclick='deleteSphere(<?=$v["idsphere"]?>)' title="Удалить"><i class="fa-solid fa-trash"></i></button>
                                </div>
                            </li>
                        <? } ?>
                    </ul>
                <? } else { ?>
                    <div class="profile-empty py-1">
                        <img src="/img/oc-error.svg">
                        <p>Сферы отсутствуют</p>
                    </div>
                <? } ?>
            </div>
        </div>
    </div>-->
    
    <div class="col-lg-6 mb-4">
        <div class="settings-card card">
            <div class="card-header">
                <h5><i class="fa-solid fa-sliders me-2"></i>Настройки руководителей</h5>
            </div>
            <form id="settingLeaders" class="needs-validation" novalidate class="card-body">
                <p class="text-muted small">Эти значения будут автоматически применяться при назначении новых руководителей.</p>

                <div class="row">
                    <div class="col-md-6 mb-4">
                        <h6 class="mb-3"><i class="fa-solid fa-user-graduate me-2"></i>Лидеры гос. структур</h6>
                        <div class="input-group mb-2">
                            <span class="input-group-text"><i class="fa-solid fa-star"></i></span>
                            <div class="form-floating">
                                <input type="text" pattern="^\d+$" class="form-control" id="gosLeaderPoints" placeholder="Изначальные баллы" value="<?=$serverInfo["LEAD_GOS_STANDART_BALLS"]?>">
                                <label for="gosLeaderPoints">Изначальные баллы</label>
                            </div>
                        </div>
                        <div class="input-group mb-2">
                            <span class="input-group-text"><i class="fa-solid fa-circle-exclamation"></i></span>
                            <div class="form-floating">
                                <input type="text" pattern="^\d+$" class="form-control" id="gosLeaderReprimands" placeholder="Максимум выговоров" value="<?=$serverInfo["LEAD_GOS_MAX_VIGS"]?>">
                                <label for="gosLeaderReprimands">Максимум выговоров</label>
                            </div>
                        </div>
                        <div class="input-group">
                            <span class="input-group-text"><i class="fa-solid fa-triangle-exclamation"></i></span>
                            <div class="form-floating">
                                <input type="text" pattern="^\d+$" class="form-control" id="gosLeaderWarnings" placeholder="Максимум предупреждений" value="<?=$serverInfo["LEAD_GOS_MAX_PREDS"]?>">
                                <label for="gosLeaderWarnings">Максимум предупреждений</label>
                            </div>
                        </div>
                    </div>

                    <div class="col-md-6 mb-4">
                        <h6 class="mb-3"><i class="fa-solid fa-user-nurse me-2"></i>Заместители гос. структур</h6>
                        <div class="input-group mb-2">
                            <span class="input-group-text"><i class="fa-solid fa-star"></i></span>
                            <div class="form-floating">
                                <input type="text" pattern="^\d+$" class="form-control" id="gosDeputyPoints" placeholder="Изначальные баллы" value="<?=$serverInfo["ZAM_GOS_STANDART_BALLS"]?>">
                                <label for="gosDeputyPoints">Изначальные баллы</label>
                            </div>
                        </div>
                        <div class="input-group mb-2">
                            <span class="input-group-text"><i class="fa-solid fa-circle-exclamation"></i></span>
                            <div class="form-floating">
                                <input type="text" pattern="^\d+$" class="form-control" id="gosDeputyReprimands" placeholder="Максимум выговоров" value="<?=$serverInfo["ZAM_GOS_MAX_VIGS"]?>">
                                <label for="gosDeputyReprimands">Максимум выговоров</label>
                            </div>
                        </div>
                        <div class="input-group">
                            <span class="input-group-text"><i class="fa-solid fa-triangle-exclamation"></i></span>
                            <div class="form-floating">
                                <input type="text" pattern="^\d+$" class="form-control" id="gosDeputyWarnings" placeholder="Максимум предупреждений" value="<?=$serverInfo["ZAM_GOS_MAX_PREDS"]?>">
                                <label for="gosDeputyWarnings">Максимум предупреждений</label>
                            </div>
                        </div>
                    </div>

                    <div class="col-md-6 mb-4">
                        <h6 class="mb-3"><i class="fa-solid fa-user-secret me-2"></i>Лидеры нелегальных орг.</h6>
                        <div class="input-group mb-2">
                            <span class="input-group-text"><i class="fa-solid fa-star"></i></span>
                            <div class="form-floating">
                                <input type="text" pattern="^\d+$" class="form-control" id="ilegalLeaderPoints" placeholder="Изначальные баллы" value="<?=$serverInfo["LEAD_NEL_STANDART_BALLS"]?>">
                                <label for="ilegalLeaderPoints">Изначальные баллы</label>
                            </div>
                        </div>
                        <div class="input-group mb-2">
                            <span class="input-group-text"><i class="fa-solid fa-circle-exclamation"></i></span>
                            <div class="form-floating">
                                <input type="text" pattern="^\d+$" class="form-control" id="ilegalLeaderReprimands" placeholder="Максимум выговоров" value="<?=$serverInfo["LEAD_NEL_MAX_VIGS"]?>">
                                <label for="ilegalLeaderReprimands">Максимум выговоров</label>
                            </div>
                        </div>
                        <div class="input-group">
                            <span class="input-group-text"><i class="fa-solid fa-triangle-exclamation"></i></span>
                            <div class="form-floating">
                                <input type="text" pattern="^\d+$" class="form-control" id="ilegalLeaderWarnings" placeholder="Максимум предупреждений" value="<?=$serverInfo["LEAD_NEL_MAX_PREDS"]?>">
                                <label for="ilegalLeaderWarnings">Максимум предупреждений</label>
                            </div>
                        </div>
                    </div>

                    <div class="col-md-6 mb-4">
                        <h6 class="mb-3"><i class="fa-solid fa-user-ninja me-2"></i>Заместители нелегальных орг.</h6>
                        <div class="input-group mb-2">
                            <span class="input-group-text"><i class="fa-solid fa-star"></i></span>
                            <div class="form-floating">
                                <input type="text" pattern="^\d+$" class="form-control" id="ilegalDeputyPoints" placeholder="Изначальные баллы"  value="<?=$serverInfo["ZAM_NEL_STANDART_BALLS"]?>">
                                <label for="ilegalDeputyPoints">Изначальные баллы</label>
                            </div>
                        </div>
                        <div class="input-group mb-2">
                            <span class="input-group-text"><i class="fa-solid fa-circle-exclamation"></i></span>
                            <div class="form-floating">
                                <input type="text" pattern="^\d+$" class="form-control" id="ilegalDeputyReprimands" placeholder="Максимум выговоров" value="<?=$serverInfo["ZAM_NEL_MAX_VIGS"]?>">
                                <label for="ilegalDeputyReprimands">Максимум выговоров</label>
                            </div>
                        </div>
                        <div class="input-group">
                            <span class="input-group-text"><i class="fa-solid fa-triangle-exclamation"></i></span>
                            <div class="form-floating">
                                <input type="text" pattern="^\d+$" class="form-control" id="ilegalDeputyWarnings" placeholder="Максимум предупреждений" value="<?=$serverInfo["ZAM_NEL_MAX_PREDS"]?>">
                                <label for="ilegalDeputyWarnings">Максимум предупреждений</label>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="d-grid">
                    <button class="btn main-btn" type="submit"><i class="bi bi-check-circle-fill me-2"></i>Сохранить все настройки</button>
                </div>
            </form>
        </div>
    </div>
</div>

<script>
    function changeSphere(id) {

    }

    function deleteSphere(id) {
        $("#deleteSphere").modal("show")
        
    }
    
    function addRole() {
        $("#changeRole").modal("show");
        $("#changeRoleForm").empty();
        $("#changeRoleForm").append('<?= $loadSpinner ?>');
        $.post('/api/site/load-role-info.php').done(function(data) {
            $("#changeRoleForm").empty();
            $("#changeRoleForm").append(data);
            $("#changeRoleForm").removeClass('was-validated');

            $('#changeRoleSpheres').multiselect({
                buttonClass: 'form-select multi-fix',
                templates: {
                    button: '<button type="button" class="multiselect dropdown-toggle" data-bs-toggle="dropdown"><span class="multiselect-selected-text"></span></button>',
                }
            });
            $('#changePermisionsRole').multiselect({
                buttonClass: 'form-select multi-fix',
                templates: {
                    button: '<button type="button" class="multiselect dropdown-toggle" data-bs-toggle="dropdown"><span class="multiselect-selected-text"></span></button>',
                }
            });
        })
        .catch(function(data){
            round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
        });
    }

    function changeRole(id) {
        $("#changeRole").modal("show");
        $("#changeRoleForm").empty();
        $("#changeRoleForm").append('<?= $loadSpinner ?>');
        $.post('/api/site/load-role-info.php', {
            roleid: id
        }).done(function(data) {
            $("#changeRoleForm").empty();
            $("#changeRoleForm").append(data);
            $("#changeRoleForm").removeClass('was-validated');

            $('#changeRoleSpheres').multiselect({
                buttonClass: 'form-select multi-fix',
                templates: {
                    button: '<button type="button" class="multiselect dropdown-toggle" data-bs-toggle="dropdown"><span class="multiselect-selected-text"></span></button>',
                }
            });
            $('#changePermisionsRole').multiselect({
                buttonClass: 'form-select multi-fix',
                templates: {
                    button: '<button type="button" class="multiselect dropdown-toggle" data-bs-toggle="dropdown"><span class="multiselect-selected-text"></span></button>',
                }
            });
        })
        .catch(function(data){
            round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
        });
    }

    function submitAddRole() {
        event.preventDefault();
        event.stopPropagation();
        $("#changeRoleForm").addClass('was-validated');
        if ($("#changeRoleForm")[0].checkValidity()) {

            spheres = Object.values($("#changeRoleSpheres option:selected").map(function(a, item) {
                return item.value;
            }));
            spheres.length = spheres.length - 2;
            spheres = spheres.join(';');
            if (spheres.length > 0) {
                spheres += ";";
            }

            permissions = Object.values($("#changePermisionsRole option:selected").map(function(a, item) {
                return item.value;
            }));
            permissions.length = permissions.length - 2;
            permissions = permissions.join(';');
            if (permissions.length > 0) {
                permissions += ";";
            }

            $(this).find('button[type="submit"]').attr("disabled", "");
            $(this).find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
            $.post('/api/site/set-role-add.php', {
                roleName: $('#roleNameInput').val(),
                roleBFF: $('#rolebffInput').val(),
                rolePrefix: $('#roleScrInput').val(),
                roleStage: $('#roleStageInput').val(),
                rolePermissions: permissions,
                roleSpheres: spheres 
            }).done(function(data) {
                if (data.success) {
                    round_success_noti(data.msg);
                    $("#changeRole").modal("hide");
                    settings();
                } else {
                    $("#changeRoleForm").find('button[type="submit"]').removeAttr("disabled").empty().append("Сохранить");
                    round_error_noti(data.msg);
                }
            })
            .catch(function(data){
                round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                $("#changeRoleForm").find('button[type="submit"]').removeAttr("disabled").empty().append("Сохранить");
            });
        }
    }

    function submitChangeRole() {
        event.preventDefault();
        event.stopPropagation();
        $("#changeRoleForm").addClass('was-validated');
        if ($("#changeRoleForm")[0].checkValidity()) {

            spheres = Object.values($("#changeRoleSpheres option:selected").map(function(a, item) {
                return item.value;
            }));
            spheres.length = spheres.length - 2;
            spheres = spheres.join(';');
            if (spheres.length > 0) {
                spheres += ";";
            }

            permissions = Object.values($("#changePermisionsRole option:selected").map(function(a, item) {
                return item.value;
            }));
            permissions.length = permissions.length - 2;
            permissions = permissions.join(';');
            if (permissions.length > 0) {
                permissions += ";";
            }

            $(this).find('button[type="submit"]').attr("disabled", "");
            $(this).find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
            $.post('/api/site/set-role-change.php', {
                roleID: $("#roleid").val(),
                roleName: $('#roleNameInput').val(),
                roleBFF: $('#rolebffInput').val(),
                rolePrefix: $('#roleScrInput').val(),
                roleStage: $('#roleStageInput').val(),
                rolePermissions: permissions,
                roleSpheres: spheres 
            }).done(function(data) {
                if (data.success) {
                    round_success_noti(data.msg);
                    $("#changeRole").modal("hide");
                    settings();
                } else {
                    $("#changeRoleForm").find('button[type="submit"]').removeAttr("disabled").empty().append("Сохранить");
                    round_error_noti(data.msg);
                }
            })
            .catch(function(data){
                round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                $("#changeRoleForm").find('button[type="submit"]').removeAttr("disabled").empty().append("Сохранить");
            });
        }
    };


    $(".deleteRoleButton").on("click", function() {
        let rolename = $(this).closest("li").find(".name-role").text();
        $("#deleteRole").modal("show");
        $("#roledelete-name").text(rolename);       
        $("#deleteRole-id").val($(this).data("roleid"));
    });

    $("#roledelete-confirmbutton").on("click", function() {
        let idrole = $(this).closest("div").find("#deleteRole-id").val();
        
        $(this).attr("disabled", "");
        $(this).empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
        $.post('/api/site/delete-role.php', {
            roleid: idrole
        }).done(function(data) {
            if (data.success) {
                round_success_noti(data.msg);
                $("#deleteRole").modal("hide");
                settings();
            } else {
                $(this).removeAttr("disabled").empty().append("Удалить");
                round_error_noti(data.msg);
            }
        })
        .catch(function(data){
            round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
            $(this).removeAttr("disabled").empty().append("Удалить");
        });
    });



    $("#settingLeaders").on("submit", function(event) {
        event.preventDefault();
        event.stopPropagation();
        $(this).addClass('was-validated');
        if ($(this)[0].checkValidity()) {
            $(this).find('button[type="submit"]').attr("disabled", "");
            $(this).find('button[type="submit"]').empty().append('<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="visually-hidden" role="status">Loading...</span>');
            $.post('/api/site/set-leader-settings.php', {
                gosLeaderPoints: $('#gosLeaderPoints').val(),
                gosLeaderReprimands: $('#gosLeaderReprimands').val(),
                gosLeaderWarnings: $('#gosLeaderWarnings').val(),
                gosDeputyPoints: $('#gosDeputyPoints').val(),
                gosDeputyReprimands: $('#gosDeputyReprimands').val(),
                gosDeputyWarnings: $('#gosDeputyWarnings').val(),
                ilegalLeaderPoints: $('#ilegalLeaderPoints').val(),
                ilegalLeaderReprimands: $('#ilegalLeaderReprimands').val(),
                ilegalLeaderWarnings: $('#ilegalLeaderWarnings').val(),
                ilegalDeputyPoints: $('#ilegalDeputyPoints').val(),
                ilegalDeputyReprimands: $('#ilegalDeputyReprimands').val(),
                ilegalDeputyWarnings: $('#ilegalDeputyWarnings').val()
            }).done(function(data) {
                if (data.success) {
                    round_success_noti(data.msg);
                    settings();
                } else {
                    $("#settingLeaders").find('button[type="submit"]').removeAttr("disabled").empty().append("Сохранить все настройки");
                    round_error_noti(data.msg);
                }
            })
            .catch(function(data){
                round_error_noti(`Ошибка на стороне сервера #${data.status}<br>Попробуйте позже`);
                $("#settingLeaders").find('button[type="submit"]').removeAttr("disabled").empty().append("Сохранить все настройки");
            });
        }
    })
</script>
<?php 

    $stmt = $_SITE_BD->prepare("SELECT * FROM `servers` WHERE `number` = :id LIMIT 1");
    $stmt->execute([ 
        ':id' => $_FIND_ID['server_id']
    ]);

    $_SERVER_INFO = $stmt->fetch(PDO::FETCH_LAZY);

?>

<div class="card mb-5 mb-xl-10" id="kt_profile_details_view">
    <div class="card-header">
        <div class="card-title m-0">
            <h3 class="fw-bold m-0">Информация о пользователе</h3>
        </div>
    </div>

    <div class="card-body p-9">
        <table class="table table-bordered table-striped">
            <tbody>
                <tr>
                    <td class="fw-bold">Игровой никнейм</td>
                    <td>
                        <?= $_FIND_ID['nickname'] ?>
                    </td>
                </tr>
                <tr>
                    <td class="fw-bold">Игровой сервер</td>
                    <td>
                        <?= $_SERVER_INFO ? $_SERVER_INFO['full_name'] : "Неизвестно" ?>
                        <span class="text-muted">(<?= $_FIND_ID['server_id'] ?>)</span>
                    </td>
                </tr>
                <tr>
                    <td class="fw-bold">Статус</td>
                    <td><?= $_FIND_ID['is_active'] ? "<span class=\"text-success\">Активирован</span>" : "<span class=\"text-danger\">Деактивирован</span>" ?></td>
                </tr>
                <tr>
                    <td class="fw-bold">Доступ</td>
                    <td><?= $_SITE['accesses'][$_FIND_ID['access']] ?? "Неизвестный" ?> <span class="text-muted">(<?= $_FIND_ID['access'] ?>)</span></td>
                </tr>
            </tbody>
        </table>
    </div>

</div>
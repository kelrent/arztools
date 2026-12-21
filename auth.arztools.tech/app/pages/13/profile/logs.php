<?php 

    $stmt = $_SITE_BD->prepare("
        SELECT 
            bl.*, 
            JSON_UNQUOTE(JSON_EXTRACT(bl.data, '$.server')) AS server_number,
            JSON_UNQUOTE(JSON_EXTRACT(bl.data, '$.type')) AS data_type,
            JSON_UNQUOTE(JSON_EXTRACT(bl.data, '$.nickname')) AS data_nickname,
            s.name AS server_name
        FROM `blacklist_log` bl
        LEFT JOIN `servers` s 
            ON s.number = JSON_UNQUOTE(JSON_EXTRACT(bl.data, '$.server'))
        WHERE bl.created_by = :id
        ORDER BY bl.id DESC
    ");
    $stmt->execute([':id' => $_USER['vk_id']]);
    $logList = $stmt->fetchAll(PDO::FETCH_ASSOC);
?>

<div class="card mb-5 mb-xl-10" id="kt_profile_details_view">
    <div class="card-header">
        <div class="card-title m-0">
            <h3 class="fw-bold m-0">Действия пользователя</h3>
        </div>
    </div>

    <div class="card-body p-9">
        <table class="table table-bordered table-striped">
            <tbody>
                <?php foreach($logList as $log): ?>
                    <tr>
                        <td class="w-5">
                            <?= date("d.m.Y в H:i:s", strtotime($log['created_at'])) ?>
                        </td>
                        <td>
                            <?php
                                switch($log['action']) {
                                    case 'CREATE':
                                        echo 'Занёс в ЧС ' . ($log['data_type'] == "PROJECT" ? "Проекта" : ($log['data_type'] == "SERVER" ? "Сервера" : "Администрации")) . ' игрока <a target="_blank" class="text-muted" href="/blacklist?id=' . $log['blacklist'] . '">' . $log['data_nickname'] . '</a> c сервера ' . $log['server_name'] ;
                                        break;
                                    case 'DELETE':
                                        echo 'Амнистировал игрока <a target="_blank" class="text-muted" href="/blacklist?id=' . $log['blacklist'] . '">' . $log['data_nickname'] . '</a> c сервера ' . $log['server_name'];
                                        break;
                                    case 'EDIT':
                                        echo 'Изменил ЧС игрока <a target="_blank" class="text-muted" href="/blacklist?id=' . $log['blacklist'] . '">' . $log['data_nickname'] . '</a> c сервера ' . $log['server_name'];
                                        break;
                                    default:
                                        echo 'Неизвестное действие с типом ' . $log['action'];
                                        break;
                                }
                            ?>
                        </td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</div>
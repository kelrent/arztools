<?php
$user = getUserIdFromRequest();
checkUserAccess($user);

$stmt = $DB->prepare("SELECT * FROM `arizona_tools`.`users` WHERE `auth_id` = :id");
$stmt->execute([
    ':id' => $user
]);
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
$servers = serverList();
?>

<?php if (empty($rows)): ?>
    <div class="text-center py-10">
        <span class="text-muted">Не найдено привязанных аккаунтов</span>
    </div>
<?php else: ?>
    <div class="table-responsive">
        <table class="table align-middle table-row-bordered table-row-solid gy-4 gs-9 m-0 text-start" id="sessions_body">
            <thead class="bg-light fw-semibold text-muted">
                <tr>
                    <th>Никнейм</th>
                    <th>Сервер</th>
                    <th>Версия</th>
                    <th>Последняя активность</th>
                    <th class="text-end">Действие</th>
                </tr>
            </thead>
            <tbody class="fw-semibold text-gray-700">
                <?php foreach ($rows as $user): ?>
                    <tr class="fw-semibold fs-6">
                        <td>
                            <?= $user["nick"] ?> [<?= $user["level"] ?> LVL]
                        </td>
                        <td>
                            <?php if ($user["server"] > 100 && $user["server"] < 111): ?>
                                <i class="bi bi-phone-fill text-gray-600 fs-3 me-2"></i>
                            <?php else: ?>
                                <i class="bi bi-pc-display text-gray-600 fs-3 me-2"></i>
                            <?php endif; ?>
                            <?= $servers[$user["server"]] ?? 'Неизвестно' ?> [№<?= $user["server"] ?>]
                        </td>
                        <td>
                            <?= (@$user["version"] ?? "Unknown") ?>
                        </td>
                        <td>
                            <?= date("d.m.Y в H:m", strtotime($user["updated"])) ?>
                        </td>
                        <td class="text-end">
                            <a class="btn btn-sm btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger"
                                onclick="untieAccount(<?= $user['id'] ?>, `<?= $user['nick'] ?>`, `<?= $user['server'] ?>`)">
                                Отвязать
                            </a>
                        </td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
<?php endif; ?>
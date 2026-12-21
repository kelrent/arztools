<?php
$user = getUserIdFromRequest();
checkUserAccess($user);

$stmt = $DB->prepare("SELECT * FROM `arizona_auth`.`sessions` WHERE `auth` = :id ORDER BY `id` DESC");
$stmt->execute([':id' => $user]);
$sessions = $stmt->fetchAll(PDO::FETCH_ASSOC);

function mapSessionToRow(array $session): array
{
    $currentToken = $_COOKIE['jwt'] ?? null;
    $isCurrent = $session['token'] === $currentToken;

    $location = getIPDetails($session['ip_address']);
    $locationText = $location ? "{$location['country']}, {$location['city']}" : 'Неизвестно';

    $deviceType = isMobileDevice($session['browser']) ? 'Мобильное устройство' : 'Компьютер';
    $browser = getFullBrowserName($session['browser']);

    return [
        'isCurrent' => $isCurrent,
        'status' => $isCurrent ? 'Текущая' : 'Активна',
        'device' => "$deviceType - $browser",
        'location' => $locationText,
        'lastActivity' => $session['last_activity'],
        'id' => $session['id'],
    ];
}

$rows = [];
foreach ($sessions as $session) {
    if ((time() - strtotime($session['last_activity'])) > 7 * 86400) {
        continue;
    }

    $rows[] = mapSessionToRow($session);
}
?>

<?php if (empty($rows)): ?>
    <div class="text-center py-10">
        <span class="text-muted">Активные сессии не найдены</span>
    </div>
<?php else: ?>
    <div class="table-responsive">
        <table class="table align-middle table-row-bordered table-row-solid gy-4 gs-9 m-0 text-start" id="sessions_body">
            <thead class="bg-light fw-semibold text-muted">
                <tr>
                    <th>Статус</th>
                    <th>Устройство</th>
                    <th>Локация</th>
                    <th>Активность</th>
                    <th class="text-end">Действие</th>
                </tr>
            </thead>
            <tbody class="fw-semibold text-gray-700">
                <?php foreach ($rows as $row): ?>
                    <tr class="<?= $row['isCurrent'] ? 'text-warning' : '' ?>">
                        <td>
                            <span
                                class="badge badge-light-<?= $row['isCurrent'] ? 'warning' : 'success' ?>"><?= $row['status'] ?></span>
                        </td>
                        <td><?= $row['device'] ?></td>
                        <td><?= $row['location'] ?></td>
                        <td><?= $row['lastActivity'] ?></td>
                        <td class="text-end">
                            <?php if (!$row['isCurrent']): ?>
                                <button onclick="deleteSession(this, <?= $row['id'] ?>)"
                                    class="btn btn-sm btn-outline btn-outline-dashed btn-outline-success btn-active-light-success">
                                    Завершить
                                </button>
                            <?php else: ?>
                                <button class="btn btn-sm btn-outline btn-outline-dashed btn-outline-warning" disabled>
                                    Завершить
                                </button>
                            <?php endif; ?>
                        </td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
<?php endif; ?>
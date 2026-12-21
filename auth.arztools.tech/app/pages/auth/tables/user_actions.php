<?php
$user = getUserIdFromRequest();
checkUserAccess($user);

$stmt = $DB->prepare("SELECT * FROM `arizona_auth`.`actions` WHERE `auth` = :id1 OR JSON_UNQUOTE(JSON_EXTRACT(log, '$.user')) = :id2 ORDER by `id` DESC");
$stmt->execute([
    ':id1' => $user,
    ':id2' => $user
]);
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
?>

<?php if (empty($rows)): ?>
    <div class="text-center py-10">
        <span class="text-muted">Список последних действий пуст</span>
    </div>
<?php else: ?>
    <div class="timeline timeline-border-dashed mh-375px me-n7 p-7"
        style="max-width: 100%; overflow-y: auto; overflow-x: hidden;">
        <?php foreach ($rows as $action): ?>
            <div class="timeline-item">
                <div class="timeline-line"></div>
                <div class="timeline-icon">
                    <i class="ki-duotone ki-message-text-2 fs-2 text-gray-500">
                        <span class="path1"></span><span class="path2"></span><span class="path3"></span>
                    </i>
                </div>
                <div class="timeline-content d-flex justify-content-between align-items-start">
                    <div class="overflow-hidden pe-3" style="max-width: calc(100% - 50px);">
                        <div class="fs-5 fw-semibold mb-2">
                            <?= $_SITE['functions']['parseLog']($action['type'], $action['log']) ?>
                        </div>
                        <div class="d-flex align-items-center mt-1 fs-6">
                            <div class="text-muted me-2 fs-7"><?= $action['time'] ?> by SYSTEM</div>
                        </div>
                    </div>
                    <?php if ($_USER['is_staff']): ?>
                        <div class="text-end">
                            <i class="fa-solid fa-xmark fs-2x text-gray-500 text-hover-danger"
                                onclick="deleteEntry(<?= $action['id'] ?>)">
                            </i>
                        </div>
                    <?php endif; ?>
                </div>
            </div>
        <?php endforeach; ?>
    </div>
<?php endif; ?>
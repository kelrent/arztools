<?php
$ID = isset($_GET['id']) ? (int) $_GET['id'] : -1;
if ($ID < 0 || ($_USER['id'] !== $ID && !$_USER['is_staff'])) {
    header('Location: /profile?id=' . $_USER['id']);
    exit();
}

$stmt = $DB->prepare("SELECT * FROM `users` WHERE `id` = :id LIMIT 1");
$stmt->execute([
    ':id' => $ID
]);
$_FIND_ID = $stmt->fetch(PDO::FETCH_LAZY);
if (!$_FIND_ID) {
    arz_post_exit('Пользователь не найден');
}

// Кешируем аватарку из VK, если привязан VK ID
if (!getenv('ZENO_SITE') && !empty($_FIND_ID['vk_id'])) {
    $vk_avatar_url = getVKAvatarURL((int)$_FIND_ID['vk_id']);
    if ($vk_avatar_url) {
        cacheUserAvatar($vk_avatar_url, (int)$_FIND_ID['id']);
    }
}

$_SESSION['id'] = $ID;

$minute_online = round((time() - strtotime($_FIND_ID['updated'])) / 60);
$hour_online = round($minute_online / 60);
$days_online = round($hour_online / 24);

if ($minute_online < 5) {
    $text_online = NULL;
} elseif ($minute_online < 60) {
    $text_online = "Был(-а) в сети $minute_online м. назад";
} elseif ($days_online < 1) {
    $text_online = "Был(-а) в сети $hour_online ч. назад";
} elseif ($days_online <= 30) {
    $text_online = "Был(-а) в сети $days_online дн. назад";
} else {
    $text_online = "Был(-а) в сети больше месяца назад";
}

$reg_days = round((time() - strtotime($_FIND_ID['created'])) / 86400);

if (isset($_SESSION['from'])) {
    $from = $_SESSION['from'];
    unset($_SESSION['from']);

    arz_redirect('//' . $from . "." . ARZ_DOMAIN . "." . ARZ_ZONE . "/profile");
}
?>

<div class="d-flex flex-column flex-column-fluid">
    <div id="kt_app_content" class="app-content flex-column-fluid py-3 py-lg-6">
        <div id="kt_app_content_container" class="app-container container-xxl">
            <div class="card mb-5 mb-xl-10">
                <div class="card-body p-9">
                    <div class="d-flex flex-column flex-sm-row align-items-center text-center text-sm-start gap-4"
                        style="min-height: 70px;">
                        <div class="flex-shrink-0" style="width:100px; height:100px;">
                            <img src="http://127.0.0.1:8083/img/auth/default_avatar.jpg?id=<?= $ID; ?>" alt="User Avatar"
                                class="rounded-circle w-100 h-100 object-fit-cover">
                        </div>
                        <div class="flex-grow-1 d-flex flex-column justify-content-center">
                            <h2 class="fw-bold mb-2 text-gray-900">
                                <?= $_FIND_ID['login'] ?? 'Неизвестный пользователь' ?>
                                <small class="text-gray-800">(<?= $_FIND_ID['id'] ?>)</small>
                            </h2>
                            <div
                                class="d-flex align-items-center justify-content-center justify-content-sm-start fw-semibold fs-6 text-gray-800">
                                <i class="ki-duotone ki-profile-circle fs-3 me-1">
                                    <span class="path1"></span><span class="path2"></span><span class="path3"></span>
                                </i>
                                <span data-bs-toggle="tooltip" title="<?= $text_online ?>">
                                    <?= $minute_online < 5 ? "Сейчас в сети" : "Не в сети" ?>
                                </span>
                            </div>
                        </div>
                        <div class="d-flex flex-wrap justify-content-center justify-content-sm-end gap-2">
                            <div class="border border-gray-300 border-dashed rounded d-flex align-items-center justify-content-center px-3 w-100 w-sm-auto"
                                style="height: 40px;" data-bs-toggle="tooltip"
                                title="<?= date("d.m.Y в H:i", strtotime($_FIND_ID['created'])) ?>">
                                <span class="fw-bold mb-0 text-gray-800 text-center">
                                    Регистрация <?= $reg_days ?> дн. назад
                                </span>
                            </div>

                            <?php if (isset($_FIND_ID['vk_id'])): ?>
                                <a href="https://vk.ru/id<?= $_FIND_ID['vk_id'] ?>"
                                    class="btn btn-icon btn-outline btn-outline-primary btn-active-light-primary d-flex align-items-center justify-content-center"
                                    style="height: 40px; width: 40px;">
                                    <i class="fab fa-vk fs-4"></i>
                                </a>
                            <?php endif;
                            if ($_FIND_ID['ds_id']): ?>
                                <a href="https://discord.com/users/<?= $_FIND_ID['ds_id'] ?>"
                                    class="btn btn-icon btn-outline btn-outline-info btn-active-light-info d-flex align-items-center justify-content-center"
                                    style="height: 40px; width: 40px;">
                                    <i class="fab fa-discord fs-4"></i>
                                </a>
                            <?php endif; ?>
                        </div>

                    </div>
                </div>
                <div class="card-footer p-0 px-5">
                    <ul
                        class="nav nav-stretch nav-line-tabs nav-line-tabs-2x border-transparent fs-5 fw-bold p-0 m-0 mt-0">
                        <?php
                        $redirectURI = 'overview.php';
                        $menuItems = [
                            ['text' => 'Код авторизации', 'url' => "/profile?id={$_FIND_ID['id']}", 'redirect' => 'overview.php'],
                            ['text' => 'Игровые аккаунты', 'url' => "/profile?id={$_FIND_ID['id']}&tools", 'redirect' => 'tools.php'],
                            ['text' => 'Лог действий', 'url' => "/profile?id={$_FIND_ID['id']}&actions", 'redirect' => 'actions.php'],
                            ['text' => 'Настройки', 'url' => "/profile?id={$_FIND_ID['id']}&settings", 'redirect' => 'settings.php']
                        ];
                        foreach ($menuItems as $item):
                            $isActiveClass = ($_SERVER['REQUEST_URI'] == $item['url']) ? 'active' : '';
                            if ($_SERVER['REQUEST_URI'] == $item['url']) {
                                $redirectURI = $item['redirect'];
                            }
                            ?>
                            <li class="nav-item w-100 w-sm-auto text-center mx-0 mx-sm-2">
                                <a class="nav-link text-active-primary py-5 mx-0 mx-sm-3 <?= $isActiveClass; ?>"
                                    href="<?= $item['url'] ?>">
                                    <?= $item['text']; ?>
                                </a>
                            </li>
                        <?php endforeach; ?>
                    </ul>
                </div>
            </div>

            <div id="content-php">
                <?php include(__DIR__ . '/profile/' . $redirectURI); ?>
            </div>
        </div>
    </div>
</div>

<script>
    $(document).ready(function () {
        $('.nav-link').click(function (event) {
            event.preventDefault();
            var url = $(this).attr('href');
            $.ajax({
                url: url,
                type: 'GET',
                dataType: 'html',
                success: function (data) {
                    var content = $(data).find('#content-php').html();
                    $('#content-php').html(content);
                    $('.nav-link').removeClass('active');
                    $('.nav-link[href="' + url + '"]').addClass('active');
                },
                error: function (xhr, status, error) {
                    console.error('Ошибка при выполнении AJAX-запроса:', status, error);
                }
            });
        });
    });
</script>
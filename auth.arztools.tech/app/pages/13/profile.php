<?php

            ini_set('error_reporting', E_ALL);
            ini_set('display_errors', 1);
            ini_set('display_startup_errors', 1);

if($_USER['access'] == 0) {
    arz_get_exit("У Вас нет доступа к сайту, обратитесь к руководству проекта.");
}

$ID = isset($_GET['id']) ? (int) $_GET['id'] : -1;
if ($ID < 0 || ($_USER['id'] !== $ID && !$_USER['access'] < 3)) {
    header('Location: /profile?id=' . $_USER['id']);
    exit();
}

$stmt = $_SITE_BD->prepare("SELECT * FROM `admins` WHERE `id` = :id LIMIT 1");
$stmt->execute([ 
    ':id' => $ID
]);

$_FIND_ID = $stmt->fetch(PDO::FETCH_LAZY);
if (!$_FIND_ID) {
    arz_get_exit('Пользователь не найден');
}

?>

<div class="d-flex flex-column flex-column-fluid">
    <div id="kt_app_content" class="app-content flex-column-fluid py-3 py-lg-6">
        <div id="kt_app_content_container" class="app-container container-xxl">
            <div class="card mb-5 mb-xl-10">
                <div class="card-body pt-9 pb-0">
                    <div class="d-flex flex-wrap flex-sm-nowrap align-items-center">
                        <div class="me-7 mb-4">
                            <div class="symbol symbol-100px symbol-lg-160px symbol-fixed position-relative">
                                <img src="http://127.0.0.1:8083/img/auth/default_avatar.jpg?id=<?= $_USER_ID['id']; ?>" alt="User Avatar" />
                            </div>
                        </div>
                        <div class="flex-grow-1">
                            <div class="d-flex justify-content-between align-items-start flex-wrap mb-2">
                                <div>
                                    <h2 class="text-gray-900 fw-bold mb-2">
                                        <?= $_FIND_ID['nickname'] ?? 'Неизвестный пользователь' ?>
                                        <small class="text-gray-400">(<?= $_FIND_ID['id'] ?>)</small>
                                    </h2>
                                    <div class="d-flex align-items-center fw-semibold fs-6 text-gray-400">
                                        <span>Зарегистрирован <?= date("d.m.Y в H:i:s", $_FIND_ID['created']) ?></span>
                                    </div>
                                </div>
                                <div class="d-flex my-4">
                                    <?php if (isset($_FIND_ID['vk_id'])): ?>
                                        <a href="https://vk.ru/id<?= $_FIND_ID['vk_id'] ?>"
                                            class="btn btn-icon btn-outline btn-outline-dashed btn-outline-primary btn-active-light-primary me-2"><i
                                                class="fab fa-vk fs-4"></i></a>
                                    <?php endif;
                                    if ($_FIND_ID['discord_id']): ?>
                                        <a href="https://discord.com/users/<?= $_FIND_ID['discord_id'] ?>"
                                            class="btn btn-icon btn-outline btn-outline-dashed btn-outline-info btn-active-light-info"><i
                                                class="fab fa-discord"></i></a>
                                    <?php endif; ?>
                                </div>
                            </div>
                            <div class="d-flex flex-row flex-grow-1 align-items-start gap-2">
                                <div class="border border-gray-300 border-dashed rounded py-3 px-4 mb-3 w-auto">
                                    <h3 class="fw-bold mb-1 fs-2 text-gray-700" data-kt-countup="true"
                                        data-kt-countup-value="<?= $_FIND_ID['access'] ?>">
                                        0</h3>
                                    <span class="fw-semibold text-gray-400">Уровень доступа</span>
                                </div>
                                <div class="border border-gray-300 border-dashed rounded py-3 px-4 mb-3 w-auto">
                                    <h3 class="fw-bold mb-1 fs-2 text-gray-700" data-kt-countup="true"
                                        data-kt-countup-value="<?= $_FIND_ID['server_id'] ?>">
                                        0</h3>
                                    <span class="fw-semibold text-gray-400">Игровой сервер</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <ul class="nav nav-stretch nav-line-tabs nav-line-tabs-2x border-transparent fs-5 fw-bold p-0 m-0">
                        <?php
                        $redirectURI = 'overview.php';

                        $menuItems = [ 
                            [ 'text' => 'Информация', 'url' => "/profile?id={$_FIND_ID['id']}", 'redirect' => 'overview.php' ],
                            [ 'text' => 'Действия', 'url' => "/profile?id={$_FIND_ID['id']}&logs", 'redirect' => 'logs.php' ],

                        ];

                        foreach ($menuItems as $item):
                            $isActiveClass = ($_SERVER['REQUEST_URI'] == $item['url']) ? 'active' : '';
                            if ($_SERVER['REQUEST_URI'] == $item['url']) {
                                $redirectURI = $item['redirect'];
                            }
                            ?>
                            <li class="nav-item">
                                <a class="nav-link text-active-primary py-5 <?= $isActiveClass; ?>"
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

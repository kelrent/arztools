<?php 
    session_start();
    require_once("assets/functions.php");
    require_once("assets/assets.php");
    require_once("../connection.php");

    if (empty($_SESSION["userVK"]) || empty($_SESSION["userDiscord"])) {
        header("Location: /");
        exit;
    }

    $user = checkRemoveOnThisID($_SESSION["userDiscord"], $_SESSION["userVK"]);
    if (!$user) {
        header("Location: /profile.php");
        exit;
    }

    $query = $DB->prepare("SELECT `reason` FROM `userslogs` WHERE `typeLog` = 'REMOVE_USER' AND `idUser` = ? ORDER BY `datetimeChange` DESC");
    $query->execute([$user["id"]]);
    $res = $query->fetch();

    $reasonRemove = !empty($res) ? $res["reason"] : "Не указано";
?>
<!DOCTYPE html>
<html lang="ru" data-tag="html" data-bs-theme="dark">
<head>
    <?php head("Аккаунт отключен"); ?>
</head>
<body class="login-body d-flex justify-content-center align-items-center vh-100">
    <div class="card bg-dark text-white border-0 shadow-sm p-4" style="max-width: 400px; width: 100%;">
        <div class="text-center">
            <img src="/img/logoArzT.png"
                 alt="Логотип Arizona Leaders"
                 class="mb-3 user-select-none"
                 width="72" height="72"
                 draggable="false">
            <h1 class="h4 mb-2">ARIZONA LEADERS</h1>
            <p class="text-muted mb-4">Панель управления лидерами</p>
        </div>
        <hr class="border-secondary mt-1">
        <div class="text-center">
            <h2 class="h5 mb-2">Здравствуйте, <?=$user["nick"]?></h2>
            <h6 class="text-muted mb-3">Ошибка авторизации. Ваш аккаунт отключен по причине:</h6>
            <p class="text-danger fw-bold mb-4"><?=$reasonRemove?></p>
            <a href="/" class="btn btn-primary w-100">Выйти</a>
        </div>
    </div>
    <?php footer(); ?>
</body>
</html>

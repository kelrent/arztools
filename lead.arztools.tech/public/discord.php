<?php 
    session_start();
    require_once("assets/assets.php");
    require_once("assets/functions.php");
    require_once("../connection.php");

    if (!empty($_SESSION["userDiscord"]) or empty($_SESSION["userVK"])) {
        header("Location: /");
        exit;
    }
    if (!empty($_SESSION["userID"]) and !empty($_SESSION["userDiscord"])) {
        header("Location: /profile.php?id={$_SESSION["userID"]}");
        exit;
    }
?>
<!DOCTYPE html>
<html data-tag="html" data-bs-theme="dark">
<head>
    <? head(); ?>
</head>
<body class="login-body d-flex justify-content-center align-items-center vh-100">
    <div class="card bg-dark text-white border-0 shadow-sm" style="max-width: 320px; width: 100%;">
        <form class="card-body p-3 d-flex flex-column">
            <div class="text-center">
                <img src="/img/logoArzT.png" alt="Логотип Arizona Leaders" class="mb-3 user-select-none" width="72" height="72" draggable="false">
                <h1 class="h4 mb-1" draggable="false">ARIZONA LEADERS</h1>
                <p class="text-muted mb-4">Панель управления лидерами</p>
                <hr>
                <p class="text mb-4">Ваш аккаунт ранее не был зарегистрирован, добавьте к нему привязку Discord</p>
                <a href="/auth.php?action=login&service=discord" class="btn text-white w-100 mb-2" style="background-color: #5865F2; border-color: #5865F2;">
                    <i class="fa-brands fa-discord me-2"></i>Добавить Discord
                </a>
            </div>
        </div>
    </div>
</body>
</html>
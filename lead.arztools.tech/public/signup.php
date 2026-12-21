<?php 
    session_start();
    require_once("assets/assets.php");
    require_once("assets/functions.php");
    require_once("../connection.php");

    if (empty($_SESSION["userVK"]) || empty($_SESSION["userDiscord"])) {
        header("Location: /");
        exit;
    }

    $auth = authuser();
    if ($auth["auth"]) {
        header("Location: /profile.php?id={$auth["user"]["id"]}");
        exit;
    }

    $error = "";
    if (empty($auth["user"]) && !empty($_POST["NickName"])) {
        $status = adduser($_POST["NickName"], $_SESSION["userDiscord"], $_SESSION["userVK"], 1);
        if ($status["error"] === 0) {
            $_SESSION["sessionIP"] = $_SERVER['REMOTE_ADDR'];
            $_SESSION["userID"] = $status["id"];
            header("Location: /profile.php?id={$_SESSION["userID"]}");
            exit;
        } else {
            $error = "<p class='text-danger-emphasis mb-0'>{$status["msg"]}</p>";
        }
    }
?>
<!DOCTYPE html>
<html lang="ru" data-tag="html" data-bs-theme="dark">
<head>
    <?php head("Регистрация"); ?>
</head>
<body class="login-body d-flex justify-content-center align-items-center vh-100">
    <div class="card bg-dark text-white border-0 shadow-sm" style="max-width: 320px; width: 100%;">
        <form class="card-body p-3 d-flex flex-column needs-validation" method="post" action="" novalidate>
            <div class="text-center">
                <img src="/img/logoArzT.png"
                     alt="Логотип Arizona Leaders"
                     class="mb-3 user-select-none"
                     width="72" height="72"
                     draggable="false">
                <h1 class="h4 mb-1">ARIZONA LEADERS</h1>
                <p class="text-muted">Панель управления лидерами</p>
            </div>
            <hr class="border-secondary mt-1">
            <div class="text-center">
                <label for="NickName" class="form-label mb-3">Укажите свой игровой ник</label>
                <input
                    id="NickName"
                    name="NickName"
                    type="text"
                    class="form-control mb-3"
                    pattern="^[A-Z][a-zA-Z]+_[A-Z][a-zA-Z]+$"
                    placeholder="Пример: Roy_Shelby"
                    required
                >
                <div class="invalid-feedback mb-3">Ник должен быть в формате Name_Surname</div>
                <?=$error?>
            </div>
            <button type="submit" class="btn btn-primary w-100 mt-auto">Зарегистрироваться</button>
        </form>
    </div>
    <?php footer(); ?>
    <script src="/assets/check.js"></script>
</body>
</html>

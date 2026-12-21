<?php 
    session_start();
    require_once("assets/assets.php");
    session_destroy();
?>
<!DOCTYPE html>
<html data-tag="html" data-bs-theme="dark">
    <head>
        <? head(); ?>
    </head>
    <body class="fix-tech">
        <div class="tech-cont">
            <img src="https://cdn-icons-png.flaticon.com/512/4230/4230963.png">
            <h1 class="main-tech-cont">Упс!</h1>
            <h1 class="mb-3">Кажется мы сейчас обслуживаем сайт</h1>
            <h2 class="mb-3">Обратитесь к администратору за разъяснениями или попробуйте подождать</h2>
            <a href="/" class="btn btn-primary w-100">Вернуться на сайт</a>
        </div>
    </body>
</html>



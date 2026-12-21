<?
    http_response_code(403);
?>
<!DOCTYPE html>
<html data-tag="html" data-bs-theme="dark">
    <head>
        <? 
            require_once("assets/assets.php");
            head("403"); 
        ?>
    </head>
    <body class="fix-tech">
        <div style="padding-top: 45rem;" class="text-center">
            <div class="position-absolute top-50 start-50 translate-middle text-center">
                <h1 style="font-size: 11rem;">403</h1>
            </div>  
            <p>Вернуться назад на сайт <a href="/">Arizona Leaders</a></p>
        </div>
        <? footer(); ?>
    </body>
</html>
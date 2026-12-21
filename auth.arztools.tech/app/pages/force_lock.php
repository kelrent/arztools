<?php
$force_msg = isset($force_msg) && mb_strlen($force_msg) > 0 ? $force_msg : 'Неизвестная ошибка, обратитесь к разработчикам!';
$force_button ??= false;
$payload = isset($_COOKIE['jwt']) ? jwt_decode($_COOKIE['jwt']) : [];
$back_btn = $force_button ? '<a class="btn btn-lg btn-primary" href="/login">Вернуться назад</a><br>' : '';
?>

<div class="d-flex justify-content-between flex-column-fluid flex-column w-100 mw-450px">
    <div class="d-flex flex-stack py-2">
        <div class="me-2"></div>
    </div>
    <div class="py-20">
        <div class="card-body">
            <div class="text-start mb-10">
                <h1 class="text-gray-700 mb-3 fs-3x" data-kt-translate="sign-up-title">
                    <?= !empty($payload['login']) ? "Привет, {$payload['login']}!" : 'Добро пожаловать!'; ?>
                </h1>
                <div class="text-gray-400 fw-semibold fs-6" data-kt-translate="general-desc">
                    При совершении действия возникла ошибка
                </div>
            </div>
            
            <div class="row fv-row mb-10">
                <div class="text-gray-800 fw-semibold fs-2">
                    <?= $force_msg ?>
                </div>
            </div>
            <div class="d-grid text-center">
                <?= $back_btn ?>
                <a href="/logout">Выйти</a>
            </div>
        </div>
    </div>
    <div class="m-0">
        <a href="https://arztools.tech/links/ds">Техническая поддержка</a>
    </div>
</div>
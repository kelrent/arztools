
<div class="d-flex justify-content-between flex-column-fluid flex-column w-100 mw-450px">
    <div class="d-flex flex-stack py-2">
        <div class="me-2"></div>
    </div>
    <div class="py-20">
            <div class="card-body">
                <div class="text-start mb-10">
                    <h1 class="text-gray-700 mb-3 fs-3x" data-kt-translate="sign-in-title">Вход в аккаунт</h1>
                    <div class="text-gray-400 fw-semibold fs-6" data-kt-translate="general-desc">Система авторизации
                        Arizona Auth</div>
                </div>
                <button class="btn btn-primary btn-login w-100">Войти через Arizona Auth</button>
            </div>
    </div>
    <div class="m-0">
        <div class="d-grid text-center mt-5">
            <a href="https://auth.<?= ARZ_DOMAIN . '.' . ARZ_ZONE; ?>/register/?from=13" class="link-primary fs-5 fw-bold text-hover-underline"
                data-kt-translate="sign-up-head-link">У меня нет аккаунта. Пройти регистрацию</a>
        </div>
    </div>
</div>

<script>
    $('.btn-login').click(function(){
        $(location).attr('href','//auth.<?php echo ARZ_DOMAIN . '.' . ARZ_ZONE; ?>/login/?from=13')
    })
</script>

<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

unset($_SESSION['vk_data']);
unset($_SESSION['discord_data']);

$auth_redirect = 'http://auth.zeno.localhost:8082/login';

if (isset($_GET['code']) && isset($_GET['state']) && str_starts_with($_GET['state'], 'vk-auth')) {
    $params = array(
        'client_id' => VK_APP_ID,
        'client_secret' => VK_APP_KEY,
        'redirect_uri' => $auth_redirect,
        'code' => $_GET['code']
    );

    $ch = curl_init('https://oauth.vk.ru/access_token?' . urldecode(http_build_query($params)));
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_HEADER, false);
    $data = curl_exec($ch);
    curl_close($ch);

    $data = json_decode($data, true);
    if (!empty($data['access_token'])) {
        $stmt = $DB->prepare("SELECT `login`, `id`, `password` FROM `users` WHERE `vk_id` = :vk_id");
        $stmt->execute([ 
            ':vk_id' => $data['user_id']
        ]);
        $vk_auth = $stmt->fetchAll(PDO::FETCH_ASSOC);
        if (!isset($vk_auth[0])) {
            arz_redirect('/register/', true);
        }

        $protect = ProtectString($vk_auth[0]['password']);
        $jwt = jwt_encode($vk_auth[0]['id'], $vk_auth[0]['login'], $protect);
        saveSession($DB, $vk_auth[0]['id'], $jwt, $_SERVER['HTTP_USER_AGENT'], getIpAddress());
        setcookie("jwt", $jwt, time() + (86400 * 7), "/", "." . ARZ_DOMAIN . "." . ARZ_ZONE, false, true);
    }
    arz_redirect('/profile', true);
} else if (isset($_GET['code']) && isset($_GET['state']) && str_starts_with($_GET['state'], 'discord-auth')) {
    function discordApiRequest($url, $post = false, $headers = array(), $discord_access_token = false) {
        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, TRUE);

        curl_exec($ch);

        if ($post) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($post));
        }

        $headers[] = 'Accept: application/json';
        if ($discord_access_token) {
            $headers[] = 'Authorization: Bearer ' . $discord_access_token;
        }
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        $response = curl_exec($ch);
        return json_decode($response);
    }

    $token = discordApiRequest('https://discord.com/api/oauth2/token', array(
        "grant_type" => "authorization_code",
        'client_id' => DS_APP_ID,
        'client_secret' => DS_APP_KEY,
        'redirect_uri' => $auth_redirect,
        'code' => $_GET['code']
    ));

    $user = discordApiRequest('https://discord.com/api/users/@me', false, array(), $token->access_token);
    $to_db = $user->username . '#' . $user->discriminator;
    $did = $user->id;

    $stmt = $DB->prepare("SELECT `login`, `id`, `password` FROM `users` WHERE `ds_id` = :ds_id");
    $stmt->execute([ 
        ':ds_id' => $did
    ]);
    $discord_auth = $stmt->fetchAll(PDO::FETCH_ASSOC);
    if (!isset($discord_auth[0])) {
        arz_redirect('/register/', true);
    }

    $protect = ProtectString($discord_auth[0]['password']);
    $jwt = jwt_encode($discord_auth[0]['id'], $discord_auth[0]['login'], $protect);
    saveSession($DB, $discord_auth[0]['id'], $jwt, $_SERVER['HTTP_USER_AGENT'], getIpAddress());
    setcookie("jwt", $jwt, time() + (86400 * 7), "/", "." . ARZ_DOMAIN . "." . ARZ_ZONE, false, true);
    arz_redirect('/profile', true);
} else {
    $params_vk = array(
        'client_id' => VK_APP_ID,
        'redirect_uri' => $auth_redirect,
        'response_type' => 'code',
        'state' => 'vk-auth'
    );

    if(isset($_GET['from'])) $params_vk['state'] = "vk-auth:{$_GET['from']}";

    $vk_url = 'https://oauth.vk.ru/authorize?' . urldecode(http_build_query($params_vk));
    $params_discord = array(
        'client_id' => DS_APP_ID,
        'redirect_uri' => $auth_redirect,
        'response_type' => 'code',
        'scope' => 'identify',
        'state' => 'discord-auth'
    );
    if(isset($_GET['from'])) $params_vk['state'] = "discord-auth:{$_GET['from']}";

    $discord_url = "https://discord.com/api/oauth2/authorize?" . urldecode(http_build_query($params_discord));
}

if(isset($_GET['from'])) $_SESSION['from'] = $_GET['from'];
?>

<div class="d-flex justify-content-between flex-column-fluid flex-column w-100 mw-450px">
    <div class="d-flex flex-stack py-2">
        <div class="me-2"></div>
    </div>
    <div class="py-20">
        <form class="form w-100" novalidate="novalidate" id="kt_sign_in_form" data-kt-redirect-url="/profile"
            action="/api/login">
            <div class="card-body">
                <div class="text-start mb-10">
                    <h1 class="text-gray-700 mb-3 fs-3x" data-kt-translate="sign-in-title">Вход в аккаунт</h1>
                    <div class="text-gray-400 fw-semibold fs-6" data-kt-translate="general-desc">Система авторизации
                        Arizona Auth</div>
                </div>
                <div class="fv-row mb-8">
                    <label class="form-label fw-bolder text-gray-700 fs-6">Логин</label>
                    <input class="form-control bg-transparent" type="text" placeholder="Conor" name="login"
                        autocomplete="off" data-kt-translate="sign-in-input-login" required />
                </div>
                <div class="fv-row mb-7">
                    <label class="form-label fw-bolder text-gray-700 fs-6">Пароль</label>
                    <input class="form-control bg-transparent" type="password" name="password" autocomplete="off"
                        data-kt-translate="sign-in-input-password" required />
                </div>
                <div class="d-flex flex-stack flex-wrap gap-3 fs-base fw-semibold mb-10">
                    <div></div>
                    <a href="http://127.0.0.1:3000/links/ds" class="link-primary"
                        data-kt-translate="sign-in-forgot-password">Запросить сброс пароля</a>
                </div>
                <div class="d-flex flex-stack">
                    <button id="kt_sign_in_submit" class="btn btn-primary me-2 flex-shrink-0">
                        <span class="indicator-label" data-kt-translate="sign-in-submit">Авторизоваться</span>
                        <span class="indicator-progress">
                            <span data-kt-translate="general-progress">Подождите...</span>
                            <span class="spinner-border spinner-border-sm align-middle ms-2"></span>
                        </span>
                    </button>
                    <div class="d-flex align-items-center">
                        <div class="text-gray-400 fw-semibold fs-6 me-3 me-md-6" data-kt-translate="general-or">Или
                        </div>
                        <a href="javascript:;" id="vkLink"
                            class="symbol symbol-circle symbol-45px w-45px bg-light me-3">
                            <img alt="Logo" src="/assets/media/svg/brand-logos/vk.svg" class="p-4" />
                        </a>
                        <a href="javascript:;" id="dsLink"
                            class="symbol symbol-circle symbol-45px w-45px bg-light me-3">
                            <img alt="Logo" src="/assets/media/svg/brand-logos/discord-2.svg" class="p-4" />
                        </a>
                    </div>
                </div>
            </div>
        </form>
    </div>
    <div class="m-0">
        <div class="d-grid text-center mt-5">
            <a href="/register" class="link-primary fs-5 fw-bold text-hover-underline"
                data-kt-translate="sign-up-head-link">У меня нет аккаунта. Пройти регистрацию</a>
        </div>
    </div>
</div>

<script>
    "use strict";
    var KTSigninGeneral = (function () {
        var t, e, r;
        return {
            init: function () {
                t = document.querySelector("#kt_sign_in_form");
                e = document.querySelector("#kt_sign_in_submit");
                r = FormValidation.formValidation(t, {
                    fields: {
                        login: {
                            validators: {
                                regexp: {
                                    regexp: /^[a-zA-Z0-9_.]{3,32}$/,
                                    message: "Используйте только английские буквы, цифры, точки и нижние подчеркивания. Разрешенная длина от 3 до 32 символов"
                                },
                                notEmpty: {
                                    message: "Это поле является обязательным"
                                }
                            }
                        },
                        password: {
                            validators: {
                                notEmpty: {
                                    message: "Это поле является обязательным"
                                }
                            }
                        },
                    },
                    plugins: {
                        trigger: new FormValidation.plugins.Trigger(),
                        bootstrap: new FormValidation.plugins.Bootstrap5({
                            rowSelector: ".fv-row",
                            eleInvalidClass: "",
                            eleValidClass: ""
                        })
                    },
                });

                e.addEventListener("click", function (event) {
                    event.preventDefault();
                    r.validate().then(function (status) {
                        if (status === "Valid") {
                            e.setAttribute("data-kt-indicator", "on");
                            e.disabled = true;

                            axios
                                .post('/api/login', new FormData(t))
                                .then(function (response) {
                                    if (response.data === 'ok') {
                                        location.href = '/profile';
                                    } else {
                                        Swal.fire({
                                            text: "Произошла ошибка при авторизации\n" + response.data,
                                            icon: "warning",
                                            buttonsStyling: false,
                                            confirmButtonText: "Хорошо",
                                            customClass: {
                                                confirmButton: "btn btn-primary"
                                            }
                                        });
                                    }
                                })
                                .catch(function (error) {
                                    Swal.fire({
                                        text: "При валидации данных возникла ошибка, обратитесь в поддержку.",
                                        icon: "error",
                                        buttonsStyling: false,
                                        confirmButtonText: "Хорошо",
                                        customClass: {
                                            confirmButton: "btn btn-primary"
                                        }
                                    });
                                })
                                .then(function () {
                                    e.removeAttribute("data-kt-indicator");
                                    e.disabled = false;
                                });
                        } else {
                            Swal.fire({
                                text: "При проверке данных произошла ошибка, пожалуйста, проверьте правильность введённых данных.",
                                icon: "error",
                                buttonsStyling: false,
                                confirmButtonText: "Хорошо",
                                customClass: {
                                    confirmButton: "btn btn-primary"
                                }
                            });
                        }
                    });
                });
            },
        };
    })();

    KTUtil.onDOMContentLoaded(function () {
        KTSigninGeneral.init();
    });
</script>

<script>
    document.getElementById("vkLink").onclick = function () {
        location.href = "<?php echo $vk_url ?? '404'; ?>"
    }, document.getElementById("dsLink").onclick = function () {
        location.href = "<?php echo $discord_url ?? '404'; ?>"
    };
</script>
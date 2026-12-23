<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

if (isset($_GET['remove']) && $_GET['remove'] === 'vk') {
    unset($_SESSION['vk_data']);
    arz_redirect('/register/', true);
} elseif (isset($_GET['remove']) && $_GET['remove'] === 'discord') {
    unset($_SESSION['discord_data']);
    arz_redirect('/register/', true);
} elseif (isset($_GET['reset']) && $_GET['reset'] === 'step1') {
    unset($_SESSION['vk_data']);
    unset($_SESSION['discord_data']);
    arz_redirect('/register/', true);
}

$auth_redirect = 'http://auth.zeno.localhost:8082/register';

$vk_connected = false;
$discord_connected = false;
$vk_data = null;
$discord_data = null;

if (isset($_GET['code']) && isset($_GET['state']) && $_GET['state'] == 'vk-register') {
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
        $vk_user = callVKAPI($data['access_token'], 'users.get', array('user_ids' => $data['user_id'], 'fields' => 'photo_200'));
        if ($vk_user !== false) {
            $vk_user = $vk_user[0];
            
            $stmt = $DB->prepare("SELECT `login`,`id` FROM `users` WHERE `vk_id` = :vk_id");
            $stmt->execute([ 
                ':vk_id' => $data['user_id']
            ]);
            $is_exist = $stmt->fetch(PDO::FETCH_ASSOC);

            if ($is_exist) {
                arz_get_exit('Подключенный VK уже привязан к аккаунту ' . $is_exist['login'] . ' [#' . $is_exist['id'] . '].<br>Попробуйте авторизоваться через VK или обратитесь в <a target="_blank" href="http://127.0.0.1:3000/links/ds">поддержку</a>');
            }

            $_SESSION['vk_data'] = [
                'id' => $data['user_id'],
                'name' => $vk_user["first_name"] . " " . $vk_user["last_name"],
                'photo' => $vk_user["photo_200"]
            ];
            $vk_connected = true;
            $vk_data = $_SESSION['vk_data'];
        }
    }
    arz_redirect('/register/', true);
} else if (isset($_GET['code']) && isset($_GET['state']) && $_GET['state'] == 'discord-register') {
    function discordApiRequest($url, $post = false, $headers = array(), $discord_access_token = false) {
        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

        if (is_array($post) || is_object($post)) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($post));
        }

        $headers[] = 'Accept: application/json';

        if ($discord_access_token) $headers[] = 'Authorization: Bearer ' . $discord_access_token;

        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);

        $response = curl_exec($ch);
        if ($response === false) {
            echo 'cURL error: ' . curl_error($ch);
            return null;
        }

        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        if ($httpCode >= 400) {
            echo 'API error: ' . $response;
            return null;
        }

        curl_close($ch);

        return json_decode($response);
    }

    $token = discordApiRequest('https://discord.com/api/oauth2/token', array(
        "grant_type" => "authorization_code",
        'client_id' => DS_APP_ID,
        'client_secret' => DS_APP_KEY,
        'redirect_uri' => $auth_redirect,
        'code' => $_GET['code']
    ));

    if ($token === null) arz_get_exit('Произошла ошибка при получении информации от API Discord');

    $user = discordApiRequest('https://discord.com/api/v10/users/@me', false, array(), $token->access_token);

    $stmt = $DB->prepare("SELECT `login`,`id` FROM `users` WHERE `ds_id` = :ds_id");
    $stmt->execute([ 
        ':ds_id' => $user->id
    ]);
    $is_exist = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($is_exist) {
        arz_get_exit('Подключенный Discord уже привязан к аккаунту ' . $is_exist['login'] . ' [#' . $is_exist['id'] . '].<br>Попробуйте авторизоваться через Discord или обратитесь в <a target="_blank" href="http://127.0.0.1:3000/links/ds">поддержку</a>');
    }

    $_SESSION['discord_data'] = [
        'id' => $user->id,
        'name' => $user->username,
        'avatar' => $user->avatar ?? null
    ];
    $discord_connected = true;
    $discord_data = $_SESSION['discord_data'];

    arz_redirect('/register/', true);
}

if (isset($_SESSION['vk_data'])) {
    $vk_connected = true;
    $vk_data = $_SESSION['vk_data'];
}

if (isset($_SESSION['discord_data'])) {
    $discord_connected = true;
    $discord_data = $_SESSION['discord_data'];
}

$params_vk = array(
    'client_id' => VK_APP_ID,
    'redirect_uri' => $auth_redirect,
    'response_type' => 'code',
    'state' => 'vk-register'
);

$vk_url = 'https://oauth.vk.ru/authorize?' . urldecode(http_build_query($params_vk));

$params_discord = array(
    'client_id' => DS_APP_ID,
    'redirect_uri' => $auth_redirect,
    'response_type' => 'code',
    'scope' => 'identify',
    'state' => 'discord-register'
);

$discord_url = "https://discord.com/api/oauth2/authorize?" . urldecode(http_build_query($params_discord));

$show_step2 = $vk_connected && $discord_connected;
?>

<div class="d-flex justify-content-between flex-column-fluid flex-column w-100 mw-450px">
    <div class="d-flex flex-stack py-2">
        <div class="me-2">
            <?php if ($show_step2): ?>
                <a href="/register?reset=step1" class="btn btn-sm btn-light">
                    <i class="bi bi-arrow-left"></i> Назад
                </a>
            <?php endif; ?>
        </div>
    </div>
    <div class="py-20">
        <?php if ($show_step2): ?>
            <form class="register-form form w-100">
                <div class="card-body">
                    <div class="mb-10">
                        <h1 class="text-gray-700 mb-3 fs-3x" data-kt-translate="sign-up-title">Регистрация</h1>
                        <div class="text-gray-400 fw-semibold fs-6" data-kt-translate="general-desc">Система авторизации
                            Arizona Auth</div>
                    </div>
                    
                    <div class="mb-10">
                        <h3 class="text-gray-700 mb-5 fs-4">Шаг 2: Создание аккаунта</h3>
                        <div class="text-gray-500 mb-5">Придумайте логин и пароль для вашего аккаунта</div>
                    </div>

                    <div class="mb-10">
                        <label class="form-label fw-bolder text-gray-700 fs-6">Придумайте логин <span class="text-danger">*</span></label>
                        <input class="form-control bg-transparent" type="text" placeholder="Conor" name="login"
                            autocomplete="off" required aria-label="Введите логин" value="<?= htmlspecialchars($discord_data['name']) ?>" />
                    </div>
                    
                    <div class="mb-10" data-kt-password-meter="true">
                        <label class="form-label fw-bolder text-gray-700 fs-6">Придумайте пароль <span class="text-danger">*</span></label>
                        <div class="position-relative mb-3">
                            <input class="form-control bg-transparent" type="password" name="password" autocomplete="off"
                                required aria-label="Введите пароль" />
                            <span class="btn btn-sm btn-icon position-absolute translate-middle top-50 end-0 me-n2"
                                data-kt-password-meter-control="visibility" aria-label="Показать пароль">
                                <i class="bi bi-eye-slash fs-2"></i>
                                <i class="bi bi-eye fs-2 d-none"></i>
                            </span>
                        </div>
                        <div class="d-flex align-items-center mb-3" data-kt-password-meter-control="highlight">
                            <div class="flex-grow-1 bg-secondary bg-active-success rounded h-5px me-2"></div>
                            <div class="flex-grow-1 bg-secondary bg-active-success rounded h-5px me-2"></div>
                            <div class="flex-grow-1 bg-secondary bg-active-success rounded h-5px me-2"></div>
                            <div class="flex-grow-1 bg-secondary bg-active-success rounded h-5px"></div>
                        </div>
                        <div class="text-muted">Используйте не менее 8 символов, состоящих из букв, цифр или символов</div>
                    </div>

                    <div class="mb-10">
                        <h6 class="text-gray-700 mb-3">Привязанные социальные сети:</h6>
                        <div class="row g-3">
                            <div class="col-6">
                                <div class="card border-success border-2">
                                    <div class="card-body p-3">
                                        <div class="d-flex align-items-center">
                                            <div class="symbol symbol-30px me-3">
                                                <img src="<?= $vk_data['photo'] ?>" alt="VK" class="rounded-circle">
                                            </div>
                                            <div>
                                                <h6 class="fw-bold text-gray-800 mb-0 fs-6">VK</h6>
                                                <small class="text-muted"><?= htmlspecialchars($vk_data['name']) ?></small>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="col-6">
                                <div class="card border-success border-2">
                                    <div class="card-body p-3">
                                        <div class="d-flex align-items-center">
                                            <div class="symbol symbol-30px me-3">
                                                <?php if (!empty($discord_data['avatar'])): ?>
                                                    <img src="https://cdn.discordapp.com/avatars/<?= $discord_data['id'] ?>/<?= $discord_data['avatar'] ?>.png" alt="Discord" class="rounded-circle" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                                                    <div class="symbol-label d-flex align-items-center justify-content-center rounded-circle" style="display: none; background: linear-gradient(135deg, #<?= substr(md5($discord_data['id']), 0, 6) ?>, #<?= substr(md5($discord_data['id']), 6, 6) ?>);">
                                                        <svg width="15" height="15" viewBox="0 0 24 24" fill="white">
                                                            <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                                                        </svg>
                                                    </div>
                                                <?php else: ?>
                                                    <div class="symbol-label d-flex align-items-center justify-content-center rounded-circle" style="background: linear-gradient(135deg, #<?= substr(md5($discord_data['id']), 0, 6) ?>, #<?= substr(md5($discord_data['id']), 6, 6) ?>);">
                                                        <svg width="15" height="15" viewBox="0 0 24 24" fill="white">
                                                            <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                                                        </svg>
                                                    </div>
                                                <?php endif; ?>
                                            </div>
                                            <div>
                                                <h6 class="fw-bold text-gray-800 mb-0 fs-6">Discord</h6>
                                                <small class="text-muted"><?= htmlspecialchars($discord_data['name']) ?></small>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="d-grid text-center mb-4">
                        <button type="submit" id="kt_register_submit" class="btn btn-lg btn-primary">
                            <span class="spinner-border spinner-border-sm d-none" role="status" aria-hidden="true"></span>
                            Завершить регистрацию
                        </button>
                    </div>

                    <div class="d-grid text-center">
                        <a href="/login" class="link-primary fs-5 fw-bold text-hover-underline"
                            data-kt-translate="sign-up-head-link">У меня уже есть аккаунт</a>
                    </div>
                </div>
            </form>
        <?php else: ?>
            <div class="card-body">
            <div class="mb-10">
                <h1 class="text-gray-700 mb-3 fs-3x" data-kt-translate="sign-up-title">Регистрация</h1>
                <div class="text-gray-400 fw-semibold fs-6" data-kt-translate="general-desc">Система авторизации
                    Arizona Auth</div>
            </div>
            
            <div class="mb-10">
                <h3 class="text-gray-700 mb-5 fs-4">Шаг 1: Привязка социальных сетей</h3>
                <div class="text-gray-500 mb-5">Для завершения регистрации необходимо привязать обе социальные сети</div>
                
                <div class="row g-3 mb-5">
                    <div class="col-12">
                        <div class="card border-2 <?= $vk_connected ? 'border-success' : 'border-light' ?>">
                            <div class="card-body p-4">
                                <div class="d-flex align-items-center">
                                    <div class="symbol symbol-40px me-3">
                                        <?php if ($vk_connected): ?>
                                            <img src="<?= $vk_data['photo'] ?>" alt="VK" class="rounded-circle">
                                        <?php else: ?>
                                            <div class="symbol-label bg-primary d-flex align-items-center justify-content-center rounded-circle">
                                                <i class="fab fa-vk text-white fs-4"></i>
                                            </div>
                                        <?php endif; ?>
                                    </div>
                                    <div class="flex-grow-1">
                                        <div class="d-flex align-items-center justify-content-between">
                                            <div>
                                                <h6 class="fw-bold text-gray-800 mb-0">
                                                    <?= $vk_connected ? 'VK привязан' : 'VK' ?>
                                                </h6>
                                                <?php if ($vk_connected): ?>
                                                    <small class="text-muted"><?= $vk_data['name'] ?></small>
                                                <?php else: ?>
                                                    <small class="text-muted">Привяжите ваш VK</small>
                                                <?php endif; ?>
                                            </div>
                                            <div>
                                                <?php if ($vk_connected): ?>
                                                    <button type="button" class="btn btn-sm btn-outline-dark border border-dashed" onclick="removeSocialNetwork('vk')" title="Отвязать VK">
                                                        Отмена
                                                    </button>
                                                <?php else: ?>
                                                    <button type="button" class="btn btn-primary btn-sm" onclick="location.href='<?= $vk_url ?>'">
                                                        Привязать
                                                    </button>
                                                <?php endif; ?>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="col-12">
                        <div class="card border-2 <?= $discord_connected ? 'border-success' : 'border-light' ?>">
                            <div class="card-body p-4">
                                <div class="d-flex align-items-center">
                                    <div class="symbol symbol-40px me-3">
                                        <?php if ($discord_connected): ?>
                                            <?php if (!empty($discord_data['avatar'])): ?>
                                                <img src="https://cdn.discordapp.com/avatars/<?= $discord_data['id'] ?>/<?= $discord_data['avatar'] ?>.png" alt="Discord" class="rounded-circle" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                                                <div class="symbol-label d-flex align-items-center justify-content-center rounded-circle" style="display: none; background: linear-gradient(135deg, #<?= substr(md5($discord_data['id']), 0, 6) ?>, #<?= substr(md5($discord_data['id']), 6, 6) ?>);">
                                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                                                        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                                                    </svg>
                                                </div>
                                            <?php else: ?>
                                                <div class="symbol-label d-flex align-items-center justify-content-center rounded-circle" style="background: linear-gradient(135deg, #<?= substr(md5($discord_data['id']), 0, 6) ?>, #<?= substr(md5($discord_data['id']), 6, 6) ?>);">
                                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                                                        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                                                    </svg>
                                                </div>
                                            <?php endif; ?>
                                        <?php else: ?>
                                            <div class="symbol-label bg-primary d-flex align-items-center justify-content-center rounded-circle">
                                                <i class="fab fa-discord text-white fs-4"></i>
                                            </div>
                                        <?php endif; ?>
                                    </div>
                                    <div class="flex-grow-1">
                                        <div class="d-flex align-items-center justify-content-between">
                                            <div>
                                                <h6 class="fw-bold text-gray-800 mb-0">
                                                    <?= $discord_connected ? 'Discord привязан' : 'Discord' ?>
                                                </h6>
                                                <?php if ($discord_connected): ?>
                                                    <small class="text-muted"><?= $discord_data['name'] ?></small>
                                                <?php else: ?>
                                                    <small class="text-muted">Привяжите ваш Discord</small>
                                                <?php endif; ?>
                                            </div>
                                            <div>
                                                <?php if ($discord_connected): ?>
                                                    <button type="button" class="btn btn-sm btn-outline-dark border border-dashed" onclick="removeSocialNetwork('discord')" title="Отвязать Discord">
                                                        Отмена
                                                    </button>
                                                <?php else: ?>
                                                    <button type="button" class="btn btn-primary btn-sm" onclick="location.href='<?= $discord_url ?>'">
                                                        Привязать
                                                    </button>
                                                <?php endif; ?>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="d-grid text-center mb-4">
                <button type="button" id="kt_register_step1_submit" class="btn btn-lg btn-primary" <?= (!$vk_connected || !$discord_connected) ? 'disabled' : '' ?>>
                    Продолжить регистрацию
                </button>
            </div>

            <div class="d-grid text-center">
                <a href="/login" class="link-primary fs-5 fw-bold text-hover-underline"
                    data-kt-translate="sign-up-head-link">У меня уже есть аккаунт</a>
            </div>
            </div>
        <?php endif; ?>
    </div>
    <div class="m-0"></div>
</div>

<script>
    "use strict";
    <?php if ($show_step2): ?>
    var KTRegisterStep2 = (function () {
        var t, e, r;
        return {
            init: function () {
                t = document.querySelector(".register-form");
                e = document.querySelector("#kt_register_submit");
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
                                },
                                stringLength: {
                                    min: 8,
                                    message: "Пароль должен содержать минимум 8 символов"
                                }
                            }
                        },
                    },
                    plugins: {
                        trigger: new FormValidation.plugins.Trigger(),
                        bootstrap: new FormValidation.plugins.Bootstrap5({
                            rowSelector: ".mb-10",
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
                                .post('/api/register', new FormData(t))
                                .then(function (response) {
                                    if (response.data === 'ok') {
                                        Swal.fire({
                                            text: "Добро пожаловать! Регистрация завершена успешно.",
                                            icon: "success",
                                            buttonsStyling: false,
                                            confirmButtonText: "Продолжить",
                                            customClass: {
                                                confirmButton: "btn btn-primary"
                                            }
                                        }).then(() => {
                                            location.href = '/profile';
                                        });
                                    } else {
                                        Swal.fire({
                                            text: "Произошла ошибка при регистрации: " + response.data,
                                            icon: "error",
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
    KTRegisterStep2.init();
    <?php else: ?>
    var KTRegisterStep1 = (function () {
        var e;
        return {
            init: function () {
                e = document.querySelector("#kt_register_step1_submit");

                e.addEventListener("click", function (event) {
                    event.preventDefault();
                    
                    if (e.disabled) {
                        Swal.fire({
                            text: "Необходимо привязать обе социальные сети для продолжения",
                            icon: "warning",
                            buttonsStyling: false,
                            confirmButtonText: "Хорошо",
                            customClass: {
                                confirmButton: "btn btn-primary"
                            }
                        });
                        return;
                    }

                    location.reload();
                });
            },
        };
    })();
    KTRegisterStep1.init();
    <?php endif; ?>
    
    function removeSocialNetwork(type) {
        window.location.href = '/register/?remove=' + type;
    }
</script>

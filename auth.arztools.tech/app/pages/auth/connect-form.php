<?php
$auth_redirect = 'http://auth.zeno.localhost:8082/connect-form';
$discord_url = "https://discord.com/api/oauth2/authorize?client_id=" . DS_APP_ID . "&redirect_uri=" . $auth_redirect . "&response_type=code&scope=identify&state=discord-connect";

$connect_msg = "";
$vk_connect = "";
$discord_connect = "";
$vk_url = "";

if (isset($_GET['code']) && isset($_GET['state']) && $_GET['state'] == 'vk-connect') {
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
        }

        $stmt = $DB->prepare("SELECT `login`,`id` FROM `users` WHERE `vk_id` = :vk_id");
        $stmt->execute([ 
            ':vk_id' => $data['user_id']
        ]);
        $is_exist = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($is_exist) {
            arz_session_unset($DB);
            arz_get_exit('Подключенный VK уже привязан к аккаунту ' . $is_exist['login'] . ' [#' . $is_exist['id'] . '].<br>Попробуйте авторизоваться через VK или обратитесь в <a target="_blank" href="http://127.0.0.1:3000/links/ds">поддержку</a>');
        }

        $stmt = $DB->prepare("UPDATE `users` SET `vk_id` = :vk_id, `vk_name` = :vk_name WHERE `id` = :id");
        $stmt->execute([ 
            ':vk_name' => ($vk_user["first_name"] . " " . $vk_user["last_name"]),
            ':vk_id' => $data['user_id'],
            ':id' => $_USER['id']
        ]);

        cacheUserAvatar($vk_user["photo_200"], $_USER['id']);

        createAction($DB, 'vk_connection', [ 
            'user' => $_USER['id'],
            'admin' => null,
            'data' => [ 
                'old_id' => $_USER['vk_id'],
                'new_id' => $data['user_id']
            ]
        ], 'auth');
    }

    arz_redirect('/connect-form/', true);
} else if (isset($_GET['code']) && isset($_GET['state']) && $_GET['state'] == 'discord-connect') {
    function discordApiRequest($url, $post = false, $headers = array(), $discord_access_token = false) {
        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, TRUE);

        if ($post) curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($post));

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

    $to_db = $user->username;
    $did = $user->id;


    $mysql_params = [ 
        ':did' => $did
    ];

    $query = "SELECT `login`,`id` FROM `users` WHERE `ds_id` = :did LIMIT 1";

    $stmt = $DB->prepare($query);
    $stmt->execute($mysql_params);

    $check_discord_exists = $stmt->fetchAll(PDO::FETCH_ASSOC);

    if (isset($check_discord_exists[0])) {
        arz_session_unset($DB);

        arz_get_exit('Подключенный Discord уже привязан к аккаунту ' . $check_discord_exists[0]['login'] . ' [#' . $check_discord_exists[0]['id'] . '].<br>Попробуйте авторизоваться через Discord или обратитесь в <a target="_blank" href="http://127.0.0.1:3000/links/ds">поддержку</a>');
    }

    $query = "UPDATE `users` SET `ds_name` = :ds_name, `ds_id` = :ds_id WHERE `id` = :id";

    $mysql_params = [ 
        ':ds_name' => $to_db,
        ':ds_id' => $did,
        ':id' => $_USER['id']
    ];

    $stmt = $DB->prepare($query);
    $stmt->execute($mysql_params);

    createAction($DB, 'discord_connection', [ 
        'user' => $_USER['id'],
        'admin' => null,
        'data' => [ 
            'old_id' => $_USER['ds_id'],
            'old_tag' => $_USER['ds_name'],
            'new_id' => $did,
            'new_tag' => $to_db
        ]
    ], 'auth');

    arz_redirect('/connect-form/', true);
}

if (!$_USER['vk_id']) {
    $connect_msg = "Для продолжения необходимо привязать ваш VK";
    $params = array(
        'client_id' => VK_APP_ID,
        'redirect_uri' => $auth_redirect,
        'response_type' => 'code',
        'state' => 'vk-connect'
    );

    $vk_url = 'https://oauth.vk.ru/authorize?' . urldecode(http_build_query($params));
    $vk_connect = '<button type="button" class="btn btn-primary" onclick="' . "$(location).attr('href','" . $vk_url . "');" . '">Подключить <i class="fab fa-vk"></i></button>';
} else if (!$_USER['ds_id']) {
    $connect_msg = "Для продолжения необходимо привязать ваш Discord";

    $discord_connect = '<button type="button" class="btn btn-primary" onclick="' . "$(location).attr('href','" . $discord_url . "');" . '">Подключить <i class="fab fa-discord"></i></button>';
} else {
    arz_redirect('/profile', true);
}
?>


<div class="d-flex justify-content-between flex-column-fluid flex-column w-100 mw-450px">
    <div class="d-flex flex-stack py-2">
        <div class="me-2"></div>
    </div>
    <div class="py-20">
        <div class="card-body">
            <div class="text-start mb-10">
                <h1 class="text-gray-700 mb-3 fs-3x" data-kt-translate="sign-up-title">
                    <?= ($_USER_ID['login'] ? "Привет, {$_USER_ID['login']}!" : 'Добро пожаловать!'); ?>
                </h1>
                <div class="text-gray-400 fw-semibold fs-6" data-kt-translate="general-desc"><?= $connect_msg ?>
                </div>
            </div>

            <div class="d-grid text-center">
                <?= $vk_connect; ?>
                <?= $discord_connect; ?>
            </div>

            <div class="d-grid text-center py-5">
                <a href="/logout">Выйти</a>
            </div>
        </div>
    </div>
    <div class="m-0">
        <a href="http://127.0.0.1:3000/links/ds">Техническая поддержка</a>
    </div>
</div>
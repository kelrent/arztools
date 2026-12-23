<?php
require __DIR__.'/db.php';
session_start();
$db = zenoDb();
$_SESSION['csrf'] ??= bin2hex(random_bytes(24));
$error = '';
$pending = $_SESSION['challenge'] ?? null;
if ($pending && $pending['until'] <= time()) {
    unset($_SESSION['challenge']);
    $pending = null;
}
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!hash_equals($_SESSION['csrf'], $_POST['csrf'] ?? '')) { http_response_code(403); exit; }
    $id = (int)($pending['id'] ?? $_POST['vk'] ?? 0);
    $user = zenoQuery($db, 'SELECT * FROM users WHERE vkid=? AND server=1 AND access>0 AND
        (accept=1 OR (registration=1 AND regtime>UNIX_TIMESTAMP()))', [$id])->fetch();
    if (!$user || $id !== (int)getenv('OWNER_VK_ID')) {
        $error = 'Нет доступа. Получите разрешение admreg в ВК.';
    } elseif (!$pending) {
        $code = (string)random_int(100000,999999);
        $ch = curl_init('https://api.vk.com/method/messages.send');
        curl_setopt_array($ch,[CURLOPT_POSTFIELDS=>http_build_query([
            'access_token'=>getenv('VK_GROUP_TOKEN'),'v'=>'5.199','user_id'=>$id,
            'random_id'=>random_int(1,2147483647),'message'=>"Zeno Tools. Код входа ($site) на 5 минут: $code"
        ]),CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT=>8]);
        $result = json_decode(curl_exec($ch) ?: '{}',true);
        if (!empty($result['response'])) {
            $pending = $_SESSION['challenge'] = ['id'=>$id,'until'=>time()+300,'tries'=>5,'code'=>$code];
        } else $error = 'ВК не доставил код. Проверьте токен и разрешите сообщения сообщества.';
    } elseif (!hash_equals($pending['code'], $_POST['code'] ?? '')) {
        if (--$_SESSION['challenge']['tries'] <= 0) { unset($_SESSION['challenge']); $pending = null; }
        $error = 'Неверный код.';
    } else {
        unset($_SESSION['challenge'], $_SESSION['csrf']);
        session_regenerate_id(true);
        if ($site === 'admin') {
            $_SESSION['userId'] = $id;
            $_SESSION['first_name'] = htmlspecialchars($user['vkname'] ?: "id$id");
            $_SESSION['last_name'] = '';
            $_SESSION['photo'] = '/assets/images/logo.svg';
            header('Location: '.($user['accept'] ? '/index.php' : '/reg.php'));
            exit;
        }
        if (!$user['accept']) {
            header('Location: http://admin.zeno.localhost:8081/login.php');
            exit;
        }
        require $root.'/functions.php';
        define('SALT',getenv('AUTH_SALT'));
        $account = zenoQuery($db,'SELECT * FROM arizona_auth.users WHERE vk_id=?',[$id])->fetch();
        if (!$account) {
            zenoQuery($db,'INSERT INTO arizona_auth.users (vk_id,vk_name,login,password,token) VALUES (?,?,?,?,?)',
                [$id,$user['vkname'],"vk$id",bin2hex(random_bytes(16)),generateRandomKey()]);
            $account = zenoQuery($db,'SELECT * FROM arizona_auth.users WHERE vk_id=?',[$id])->fetch();
        }
        if ($account['deactivated'] || $account['ban_until'] < 0 || $account['ban_until'] > time()) {
            http_response_code(403); exit;
        }
        $jwt = jwt_encode($account['id'],$account['login'],ProtectString($account['password']));
        saveSession($db,$account['id'],$jwt,$_SERVER['HTTP_USER_AGENT'] ?? 'local','127.0.0.1');
        setcookie('jwt',$jwt,['expires'=>time()+604800,'path'=>'/','httponly'=>true,'samesite'=>'Strict']);
        header('Location: /profile/');
        exit;
    }
}
?>
<!doctype html><html lang="ru"><meta charset="utf-8"><title>Zeno Tools · Вход</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{display:grid;place-items:center;min-height:100vh;margin:0;background:#10131e;color:#eef2ff;font:16px system-ui}
form{padding:32px;width:min(78vw,340px);background:#1b2031;border:1px solid #343b50;border-radius:20px}
h1{margin:0;color:#9ebaff}p{line-height:1.55}input,button{box-sizing:border-box;border:0;border-radius:9px;width:100%;margin-top:12px;padding:13px;font:inherit}
button{color:white;background:#3561df;cursor:pointer}
</style>
<form method="post"><h1>Zeno Tools</h1><p>Arizona Swag · <?= $site==='admin'?'Администрация':'Личный кабинет' ?></p>
<input name="csrf" type="hidden" value="<?= $_SESSION['csrf'] ?>">
<?php if ($error) echo '<p role="alert">'.$error.'</p>'; ?>
<?php if ($pending): ?><label>Код из личных сообщений ВК<input name="code" inputmode="numeric" pattern="[0-9]{6}" required></label>
<button>Войти</button>
<?php else: ?><label>Числовой VK ID<input name="vk" inputmode="numeric" pattern="[0-9]+" required></label>
<button>Получить код в ВК</button><?php endif; ?></form></html>
<?php exit;

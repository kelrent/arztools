<?php
// Only the loopback PHP development servers use this router.
$site = getenv('ZENO_SITE');
$host = $_SERVER['HTTP_HOST'] ?? '';
$expected = ['admin'=>'admin.zeno.localhost:8081','auth'=>'auth.zeno.localhost:8082','api'=>'127.0.0.1:8083'];
if (!isset($expected[$site]) || $host !== $expected[$site] || $_SERVER['REMOTE_ADDR'] !== '127.0.0.1'
    || (isset($_SERVER['HTTP_ORIGIN']) && $_SERVER['HTTP_ORIGIN'] !== "http://$host")) {
    http_response_code(403);
    exit;
}
$path = rawurldecode(explode('?', $_SERVER['REQUEST_URI'])[0]);
if (str_contains($path, '..') || strpbrk($path, "\\\0:") !== false || str_contains($path, '/.')) {
    http_response_code(404);
    exit;
}
$root = dirname(__DIR__) . "/$site.arztools.tech";
chdir($root);
if (preg_match('~^/(assets|img|tools|app/design)/.+\.(css|js|png|jpg|jpeg|gif|webp|svg|ico|woff2?|ttf|eot|json|mp4)$~iD', $path)
    && is_file($root.$path)) return false;
header('Cache-Control: no-store');
ini_set('session.cookie_httponly','1');
ini_set('session.cookie_samesite','Strict');
ini_set('session.use_strict_mode','1');
if ($site === 'api') {
    if (str_starts_with($path, '/dev/') || in_array($path, ['/debug','/new_accept','/check_mail','/client_info','/badge_change','/download'], true)) {
        http_response_code(404);
        exit;
    }
    if ($path === '/offline.json') {
        header('Content-Type: application/json');
        echo '{"arizona_pc":{"status":false,"info":""}}';
        exit;
    }
    if ($path === '/generate_204') { http_response_code(204); exit; }
    if ($path === '/tools/arizona/pc/version.json') {
        header('Content-Type: application/json');
        echo json_encode(['latest'=>210,'version'=>'1.26','changes'=>'','path'=>'']);
        exit;
    }
    if (in_array($path, ['/auth','/update','/updateInfo'], true)) require __DIR__.'/game.php';
    require $root.'/index.php';
    exit;
}
if ($site === 'admin') {
    if ($path === '/login.php') require __DIR__.'/login.php';
    $file = $path === '/' ? '/index.php' : $path;
    if (!preg_match('~^/(?:api/(?:[a-zA-Z0-9_-]+/)*)?[a-zA-Z0-9_-]+\.php$~D', $file)
        || in_array($file, ['/api/auth.php','/config.php'], true) || !is_file($root.$file)) {
        http_response_code(404);
        exit;
    }
    chdir(dirname($root.$file));
    require $root.$file;
    exit;
}
if ($path === '/') require $root.'/index.php';
if (in_array(rtrim($path,'/'), ['/login','/register'],true)) require __DIR__.'/login.php';
if (preg_match('~^/api/(login|register|connect)~i', $path)) { http_response_code(403); exit; }
require $root.'/render.php';

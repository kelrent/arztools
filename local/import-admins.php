<?php
if (PHP_SAPI !== 'cli') exit;
require __DIR__.'/staff.php';
try {
    if (empty($argv[1])) throw new RuntimeException('Drag an authorized JSON export onto import-admins.bat');
    $staff = staffRows(readStaffFile($argv[1]));
    $admins = [];
    foreach ($staff as $nick => $item) {
        $admins[] = [
            'nick'=>(string)$nick, 'post'=>$item['post'], 'lvl'=>$item['level'], 'realname'=>$item['name'],
            'reprimands'=>$item['reprs'], 'warns'=>$item['warns'], 'jb'=>$item['cmpls']
        ];
    }
    $json = json_encode(['server'=>1,'admins'=>$admins], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    $tmp = tempnam(__DIR__.'/data','staff-');
    if (!$tmp || file_put_contents($tmp, $json) !== strlen($json) || !rename($tmp, __DIR__.'/admins.json')) {
        if ($tmp && is_file($tmp)) unlink($tmp);
        throw new RuntimeException('Cannot write local/admins.json');
    }
    echo '[OK] Imported ',count($staff),' admins for Arizona Swag. Reconnect in game.',PHP_EOL;
} catch (RuntimeException $error) {
    fwrite(STDERR, '[ERROR] '.$error->getMessage().PHP_EOL);
    exit(1);
}

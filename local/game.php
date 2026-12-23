<?php
require __DIR__.'/db.php';
function reply(array $data = [], string $error = ''): never {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['status'=>$error === '', 'error'=>$error === '' ? 0 : 666, 'message'=>$error ?: 'OK', 'data'=>$data], JSON_UNESCAPED_UNICODE);
    exit;
}

require __DIR__.'/staff.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit; }
$login = $path === '/auth';
$in = $_POST;
if (!$in) {
    $raw = file_get_contents('php://input');
    if ($login) parse_str($raw, $in);
    else $in = json_decode($raw,true);
}
if (!is_array($in) || !is_string($in['token'] ?? null) || !preg_match('/^[a-zA-Z0-9]{20}$/D', $in['token'])) {
    reply([], 'Проверьте ключ Zeno Tools');
}
$address = getenv('SWAG_ADDRESS');
if (!$address || $address !== ($in['server'] ?? $in['address'] ?? $in['ip'] ?? null)
    || !preg_match('/^([^:\s]+):(\d{1,5})$/D',$address,$parts)) reply([], 'Укажите адрес Arizona Swag в config.env');
$db = zenoDb();
$account = zenoQuery($db, 'SELECT a.id,a.vk_id,a.vk_name,a.badges,u.nick,u.prefix,u.lvl
    FROM arizona_auth.users a JOIN arizona_admins.users u ON a.vk_id=u.vkid
    WHERE a.token=? AND a.vk_id=? AND u.server=1 AND u.accept=1 AND u.access>0
    AND COALESCE(a.deactivated,0)=0 AND a.ban_until BETWEEN 0 AND UNIX_TIMESTAMP()',
    [$in['token'] ?? '',getenv('OWNER_VK_ID')])->fetch();
if (!$account || $account['nick'] !== ($in['nick'] ?? null)) reply([], 'Проверьте ключ и ник в Zeno Tools');
$id = $account['id'];
$nick = $account['nick'];
$db->beginTransaction();
zenoQuery($db, 'SELECT id FROM arizona_auth.users WHERE id=? FOR UPDATE',[$id]);
$game = zenoQuery($db,'SELECT id,auth_id,LEAST(30,GREATEST(0,TIMESTAMPDIFF(SECOND,updated,NOW()))) AS elapsed FROM arizona_tools.users WHERE server=1 AND nick=?',[$nick])->fetch();
if ($game && $game['auth_id'] != $id) reply([], 'Ник уже привязан');
if (!$game && !$login) reply([], 'Войдите в игру повторно');
if (!$game) zenoQuery($db,'INSERT INTO arizona_tools.users (auth_id,nick,server,level) VALUES (?,?,1,?)',[$id,$nick,$account['lvl']]);
$uid = $game['id'] ?? (int)$db->lastInsertId();
if ($login) {
    zenoQuery($db,'UPDATE arizona_auth.users SET last_tools_auth=NOW(),tools_auth_count=tools_auth_count+1,last_ip=? WHERE id=?',['127.0.0.1',$id]);
} else {
    $admins = $in['admins'] ?? [];
    if (is_string($admins)) $admins = json_decode($admins,true);
    if (!is_array($admins)) reply([], 'Неверный список');
    $rep = (int)($admins[$nick]['rep'] ?? 0);
    zenoQuery($db,'UPDATE arizona_auth.users SET tools_usage_time=COALESCE(tools_usage_time,0)+? WHERE id=?',[$game['elapsed'],$id]);
    zenoQuery($db,'UPDATE arizona_tools.users SET reputation=? WHERE id=?',[$rep,$uid]);
    zenoQuery($db,'UPDATE serverlist s JOIN users u ON u.server=s.id SET u.gamerep=? WHERE s.id=1 AND u.vkid=?',[$rep,$account['vk_id']]);
    $online = ['count'=>count($admins),'report'=>(int)($in['report'] ?? 0),'update'=>['admin'=>$nick,'time'=>time()],'data'=>$admins];
    zenoQuery($db,'UPDATE arizona_auth.servers SET admins=? WHERE number=1',[json_encode($online)]);
}
zenoQuery($db,'UPDATE arizona_tools.users SET updated=NOW(),level=? WHERE id=?',[(int)($in['lvl'] ?? $account['lvl']),$uid]);
$day = zenoQuery($db,'SELECT id,data FROM online WHERE server=1 AND nick=? AND date=CURDATE() FOR UPDATE',[$nick])->fetch();
$stats = json_decode($day['data'] ?? '{}',true) + array_fill_keys(['online','report','warn','jail','ban','mute','repmute','sessions'],0);
$stats['sessions'] += (int)$login;
$stats['online'] += $login ? 0 : (int)$game['elapsed'];
$stats['report'] = (int)zenoQuery($db,'SELECT COUNT(*) FROM arizona_tools.reportsarizona WHERE auth_id=? AND datetime>=CURDATE()',[$id])->fetchColumn();
if ($day) {
    zenoQuery($db,'UPDATE online SET data=?,created_at=NOW() WHERE id=?',[json_encode($stats),$day['id']]);
} else {
    zenoQuery($db,'INSERT INTO online (nick,server,date,data) VALUES (?,1,CURDATE(),?)',[$nick,json_encode($stats)]);
}
$db->commit();
$badges = [];
$ids = json_decode($account['badges'] ?? '[]', true) ?: [];
if ($ids) {
    $slots = implode(',', array_fill(0, count($ids), '?'));
    $rows = zenoQuery($db, "SELECT b.str_id id,b.name,b.icon,b.color,b.hint,b.rarity,
        (SELECT COUNT(*) FROM arizona_auth.users u WHERE JSON_CONTAINS(u.badges, CAST(b.id AS CHAR))) AS holders
        FROM arizona_tools.badges b WHERE b.id IN ($slots) ORDER BY b.id",array_values($ids));
    foreach ($rows as $badge) {
        $badge['count'] = $badge['rarity'] > 1 ? (int)$badge['holders'] : -1;
        unset($badge['holders']);
        if (ctype_xdigit($badge['color'])) $badge['color'] = hexdec($badge['color']);
        $badges[] = $badge;
    }
}
$data = ['game'=>['nick'=>$nick,'uid'=>$uid,'server'=>1,'on_vc'=>false],
    'userlist'=>[$nick=>['status'=>true,'mobile'=>false,'glow'=>false]],'badges'=>$badges];
if (!$login) reply($data);
$data += ['server_id'=>1,'first_name'=>$account['vk_name'] ?: $nick,'last_name'=>'',
    'link'=>'https://vk.ru/id'.$account['vk_id'],'avatar'=>'http://127.0.0.1:8083/img/auth/default_avatar.jpg',
    'server_list'=>[['i'=>1,'n'=>'Arizona Swag','h'=>$parts[1],'p'=>(int)$parts[2]]],
    'global'=>[], 'tech_system'=>false, 'repmute'=>0,
    'admins_data'=>gameStaff()+['admin_tag'=>$account['prefix'],
        'limits'=>['reprs'=>3,'warns'=>2,'cmpls'=>3]]];
reply($data);

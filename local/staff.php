<?php
// The game consumes a display-only roster. Never copy account IDs or access rights.
const STAFF_BYTES = 8388608;

function staffServer(array $record): bool {
    foreach (['server','server_id'] as $key) {
        if (isset($record[$key]) && !in_array($record[$key], [1,'1'], true)) return false;
    }
    return true;
}

function staffNumber(mixed $value, int $max = 99999): ?int {
    if ($value === null || $value === '') return 0;
    if (!is_int($value) && !(is_string($value) && ctype_digit($value))) return null;
    return $value >= 0 && $value <= $max ? (int)$value : null;
}

function staffText(mixed $value): string {
    if (!is_string($value)) return '';
    $text = preg_replace('/\{[0-9a-f]{6,8}\}|[\p{C}{}]/iu', '', strip_tags($value));
    return mb_substr(trim($text), 0, 80, 'UTF-8');
}

function staffRows(string $json): array {
    $payload = json_decode(preg_replace('/^\xEF\xBB\xBF/', '', $json), true, 32);
    if (!is_array($payload) || !empty($payload['error']) || in_array($payload['status'] ?? true, [false,0,'0','error','false'], true)) {
        throw new RuntimeException('Invalid export or login required');
    }
    $data = $payload['data'] ?? $payload;
    $rows = $payload['admins'] ?? $data['admins'] ?? $data;
    if (!is_array($rows) || !array_is_list($rows) || !$rows) throw new RuntimeException('No admins found');
    if (!staffServer($payload) || (is_array($data) && !staffServer($data))) {
        throw new RuntimeException('Expected server 1');
    }
    $staff = [];
    foreach ($rows as $row) {
        if (!is_array($row) || !staffServer($row)) continue;
        $nick = is_string($row['nick'] ?? null) ? trim($row['nick']) : '';
        if (!preg_match('/^[a-zA-Z0-9_]{1,30}$/D', $nick)) continue;
        $post = staffText($row['fullpost'] ?? '') ?: staffText($row['post'] ?? '') ?: staffText($row['lvlname'] ?? '');
        $level = staffNumber($row['lvl'] ?? null, 8);
        $reprs = staffNumber($row['reprimands'] ?? null);
        $warns = staffNumber($row['warns'] ?? null);
        $cmpls = staffNumber($row['jb'] ?? null);
        if (in_array(null, [$level, $reprs, $warns, $cmpls], true) || ($post === '' && !$level)) continue;
        $staff[$nick] = [
            'post'=>$post ?: 'Неизвестный', 'name'=>staffText($row['realname'] ?? '') ?: 'Неизвестный',
            'level'=>$level, 'reprs'=>$reprs, 'warns'=>$warns, 'cmpls'=>$cmpls
        ];
    }
    if (!$staff) throw new RuntimeException('No valid admin records for server 1');
    return $staff;
}

function readStaffFile(string $file): string {
    if (!is_file($file)) throw new RuntimeException('Missing staff file');
    $raw = @file_get_contents($file, false, null, 0, STAFF_BYTES+1);
    if ($raw === false || strlen($raw) > STAFF_BYTES) throw new RuntimeException('Unreadable file or larger than 8 MiB');
    // Notepad can save plain text as UTF-16 with a byte order mark.
    if (str_starts_with($raw, "\xFF\xFE")) return mb_convert_encoding(substr($raw, 2), 'UTF-8', 'UTF-16LE');
    if (str_starts_with($raw, "\xFE\xFF")) return mb_convert_encoding(substr($raw, 2), 'UTF-8', 'UTF-16BE');
    return $raw;
}

function gameStaff(): array {
    $file = '';
    $modified = -1;
    foreach (['admins.txt', 'admins.json', 'admins.json.txt'] as $candidate) {
        $path = __DIR__.'/'.$candidate;
        $time = is_file($path) ? @filemtime($path) : false;
        if ($time !== false && $time > $modified) {
            $file = $candidate;
            $modified = $time;
        }
    }
    try {
        if ($file === '') throw new RuntimeException('Missing local/admins.txt or local/admins.json');
        $staff = staffRows(readStaffFile(__DIR__.'/'.$file));
        $status = $file.' OK, '.count($staff).' admins';
    } catch (RuntimeException $error) {
        $staff = [];
        $status = ($file === '' ? '' : $file.': ').$error->getMessage();
    }
    error_log('[Zeno staff] '.$status);
    return ['staff'=>(object)$staff, 'staff_status'=>$status, 'connected'=>count($staff)>0];
}

<?php
$report_id = filter_input(INPUT_GET, "id");
if (!is_string($report_id)) {
    sendResponse(false, 400, "ID отчёта указан неверно или не указан вообще", [], JSON_DEFAULT_FLAGS, 400);
}

$file_path = "/var/www/www-root/data/storage.arztools.tech/tech/fullinfo/{$report_id}.json";
if (!file_exists($file_path)) {
    sendResponse(false, 404, "Данный отчёт не найден или его срок уже истек", [], JSON_DEFAULT_FLAGS, 404);
}

$json_data = file_get_contents($file_path);
if ($json_data === false) {
    sendResponse(false, 500, "Ошибка чтения файла отчёта, сообщите разработчику", [ "id" => $report_id ], JSON_DEFAULT_FLAGS, 500);
}

if (isset($_GET["download"])) {
    header('Content-Type: application/json; charset=utf-8');
    header('Content-Disposition: attachment; filename="fullinfo_' . $report_id . '.json"');
    header('Content-Length: ' . strlen($json_data));

    echo $json_data;
    exit;
}

$accounts = json_decode($json_data, true);
if (!is_array($accounts)) {
    sendResponse(false, 500, "Ошибка декодирования данных отчёта, сообщите разработчику", [ "id" => $report_id ], JSON_DEFAULT_FLAGS, 500);
}

$server_str = str_pad($accounts[0]['server'], 2, '0', STR_PAD_LEFT);
$page_title = @"Аккаунты [{$server_str}]{$accounts[0]['nick']}" ?? "Отчёт об аккаунтах";

$sort_type = filter_input(INPUT_GET, "sort") ?: "none";
switch ($sort_type) {
    case "level":
        usort($accounts, function($a, $b) {
            return $b['lvl'] - $a['lvl'];
        });
    case "money":
        usort($accounts, function($a, $b) {
            return $b['all_money'] - $a['all_money'];
        });
        break;
    case "server":
        usort($accounts, function($a, $b) {
            return $a['server'] - $b['server'];
        });
        break;
    case "banned":
        usort($accounts, function($a, $b) {
            $adays = @$a["active_ban"]["days"] ?? 0;
            $bdays = @$b["active_ban"]["days"] ?? 0;
            return $bdays - $adays;
        });
        break;
    case "none":
    default:
        break;
}

function formatMoney($amount) {
    return number_format($amount, 0, '.', '.');
}

function getSourceText($found_by) {
    switch ($found_by['type']) {
        case 'cmd':
            return $found_by['value'];
        case 'email':
            return $found_by['value'];
        case 'vk':
            return "VK > {$found_by['value']}";
        case 'tg':
            return "TG > {$found_by['value']}";
        default:
            return "{$found_by['type']} 🠚 {$found_by['value']}";
    }
}

R::selectDatabase("arizona_auth");
$servers = R::findAll("servers");

function getServerName($server_id) {
    global $servers;

    foreach ($servers as $server) {
        if ($server->number == $server_id) {
            return "{$server->name} ({$server_id})";
        }
    }

    return "Server {$server_id}";
}

function getAccountStatus($active_ban) {
    if ($active_ban === null) {
        return "Аккаунт не заблокирован";
    } else {
        $reason = trim(htmlspecialchars($active_ban['reason'] ?? 'Не указана'));
        $days = $active_ban['days'] ?? 0;
        
        return "В бане на {$days} дней по причине «{$reason}»";
    }
}

function getTelegramStatus($tgId) {
    return $tgId ? "ID-{$tgId}" : "Не привязан";
}

function getVKStatus($vkId) {
    return $vkId ? "<a href='https://vk.ru/id{$vkId}' target='_blank'>ID-{$vkId}</a>" : "Не привязан";
}

function getEmailStatus($email) {
    return $email ? $email : "Не привязана";
}

$content = "";

$content .= "<div class='header-info'>
    <div class='filters'>
        <select class='sort-select' onchange='window.location.href=this.value'>
            <option value='/tech/fullinfo?id={$report_id}&sort=none'" . ($sort_type === 'none' ? ' selected' : '') . ">Не сортировать</option>
            <option value='/tech/fullinfo?id={$report_id}&sort=banned'" . ($sort_type === 'banned' ? ' selected' : '') . ">Сначала забаненые</option>
            <option value='/tech/fullinfo?id={$report_id}&sort=money'" . ($sort_type === 'money' ? ' selected' : '') . ">По деньгам</option>
            <option value='/tech/fullinfo?id={$report_id}&sort=level'" . ($sort_type === 'level' ? ' selected' : '') . ">По уровню</option>
            <option value='/tech/fullinfo?id={$report_id}&sort=server'" . ($sort_type === 'server' ? ' selected' : '') . ">По серверу</option>
        </select>
    </div>
    <div class='header-right'>
        <a href='/tech/fullinfo?id={$report_id}&download' class='download-btn'>Экспорт в JSON</a>
    </div>
</div>";

$account_number = 1;
foreach ($accounts as $account) {
    $server_name = getServerName($account['server']);
    $source_text = getSourceText($account['found_by']);
    $account_status = getAccountStatus($account['active_ban']);
    $tg_status = getTelegramStatus($account['tg_id']);
    $vk_status = getVKStatus($account['vk_id']);
    $email_status = getEmailStatus($account['email']);
    $logs_url = "https://arizonarp.logsparser.info/?server_number={$account['server']}&player={$account['uid']}";

    $block_class = ($account['active_ban'] === null) ? 'account-block-free' : 'account-block-banned';
    $content .= "<div class='account-block {$block_class}'>";
    $content .= "<div class='account-info'><span class='account-number'>{$account_number}.</span> {$server_name} → {$account['nick']}[<a href='{$logs_url}' target='_blank'>{$account['uid']}</a>] | {$account['lvl']} yp.</div>";
    $content .= "<div class='source'>Источник: {$source_text}</div>";
    $content .= "<div class='account-secondary'>Суммарно виртов: ~$" . formatMoney($account['all_money']) . " | AZ: " . formatMoney($account['az']) . "</div>";
    $content .= "<div class='social'>TG: {$tg_status}</div>";
    $content .= "<div class='social'>VK: {$vk_status}</div>";
    $content .= "<div class='social'>Почта: {$email_status}</div>";
    $content .= "<div class='status status-" . ($account['active_ban'] ? 'banned' : 'free') . "'>{$account_status}</div>";
    $content .= "<div class='punishes'>Bans: {$account['punishes_count']['ban']} | Jails: {$account['punishes_count']['jail']} | Warns: {$account['punishes_count']['warn']} | Mutes: {$account['punishes_count']['mute']} | Rmutes: {$account['punishes_count']['repmute']}</div>";
    
    if (!empty($account['ban_log'])) {
        foreach ($account['ban_log'] as $ban) {
            $content .= "<div class='ban-log'>" . getServerName($ban['server']) . " | {$ban['date']} {$ban['log']}</div>";
        }
    }
    
    $content .= "</div>";
    $account_number++;
}

$hours_ago = floor((time() - filemtime($file_path)) / 3600);

if ($hours_ago > 0) {
    $hours_ago_str = plural($hours_ago, [ 'час', 'часа', 'часов' ], true);
    $content .= "<div class='footer-info'>Информация загружена {$hours_ago_str} назад</div>";
} else {
    $content .= "<div class='footer-info'>Информация загружена менее часа назад</div>";
}

$html = "<!DOCTYPE html>
<html lang='ru'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>{$page_title}</title>
    <link rel='icon' type='image/svg+xml' href='https://api.arztools.tech/img/logo.svg'>
    <link rel='preconnect' href='https://fonts.googleapis.com'>
    <link rel='preconnect' href='https://fonts.gstatic.com' crossorigin>
    <link href='https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap' rel='stylesheet'>
    <style>
        body {
            background-color: #0E1015;
            color: #eee;
            font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
            margin: 15px;
            line-height: 1.4;
        }
        a {
            color: inherit;
            text-decoration: underline;
        }
        a:hover {
            color: #4a7cff;
        }
        .header-info {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
            color: #888;
            font-size: 14px;
        }
        .filters {
            display: flex;
            align-items: center;
            gap: 15px;
        }
        .sort-select {
            background-color: #333;
            color: #eee;
            border: 1px solid #555;
            border-radius: 4px;
            padding: 6px 12px;
            font-size: 13px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.1s;
            outline: none;
        }
        .sort-select:hover {
            background-color: #444;
            border-color: #666;
        }
        .sort-select:focus {
            border-color: #6099FF;
            box-shadow: 0 0 0 2px rgba(96, 153, 255, 0.2);
        }
        .header-right {
            display: flex;
            align-items: center;
            gap: 15px;
        }
        .download-btn {
            background-color: #6099FF;
            color: #eee;
            padding: 6px 12px;
            text-decoration: none;
            border-radius: 4px;
            font-size: 13px;
            font-weight: bold;
            transition: all 0.1s;
        }
        .download-btn:hover {
            background-color:rgb(70, 137, 253);
            color: #fff;
        }
        .account-block {
            border: 1px solid #333;
            margin-bottom: 15px;
            padding: 15px;
            background-color: #1a1a1a;
            border-radius: 5px;
        }
        .account-block-free {
            background-color: rgba(76, 102, 175, 0.05);
        }
        .account-block-banned {
            background-color: rgba(255, 50, 50, 0.1);
        }
        .source {
            color: #fff;
            opacity: 0.5;
            font-size: 12px;
            margin-bottom: 15px;
        }
        .account-info {
            color: #fff;
            font-weight: bold;
        }
        .account-number {
            color: #888;
            font-weight: normal;
            margin-right: 5px;
        }
        .account-secondary {
            color:rgb(89, 207, 162);
        }
        .social {
            color: #FFC107;
        }
        .status {
            font-weight: bold;
            margin-top: 15px;
        }
        .status-free {
            color: #4CAF50;
        }
        .status-banned {
            color: #F44336;
        }
        .punishes {
            color: #FF5722;
            font-size: 12px;
            margin-bottom: 5px;
        }
        .ban-log {
            color: #FF9800;
            font-size: 12px;
            margin-top: 5px;
            padding-left: 10px;
            border-left: 2px solid #FF9800;
        }
        .footer-info {
            text-align: center;
            color: #888;
            font-size: 14px;
        }
    </style>
</head>
<body>
    {$content}
</body>
</html>";

header("Content-Type: text/html");
exit($html);

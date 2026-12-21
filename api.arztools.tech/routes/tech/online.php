<?php
$report_id = filter_input(INPUT_GET, "id");
if (!is_string($report_id)) {
    sendResponse(false, 400, "ID отчёта указан неверно или не указан вообще", [], JSON_DEFAULT_FLAGS, 400);
}

$file_path = "/var/www/www-root/data/storage.arztools.tech/tech/online/{$report_id}.json";
if (!file_exists($file_path)) {
    sendResponse(false, 404, "Данный отчёт не найден или его срок уже истек", [], JSON_DEFAULT_FLAGS, 404);
}

$json_data = file_get_contents($file_path);
if ($json_data === false) {
    sendResponse(false, 500, "Ошибка чтения файла отчёта, сообщите разработчику", [ "id" => $report_id ], JSON_DEFAULT_FLAGS, 500);
}

if (isset($_GET["download"])) {
    header('Content-Type: application/json; charset=utf-8');
    header('Content-Disposition: attachment; filename="online_' . $report_id . '.json"');
    header('Content-Length: ' . strlen($json_data));

    echo $json_data;
    exit;
}

$data = json_decode($json_data, true);
if (!is_array($data)) {
    sendResponse(false, 500, "Ошибка декодирования данных отчёта, сообщите разработчику", [ "id" => $report_id ], JSON_DEFAULT_FLAGS, 500);
}

$nickname = $data['nickname'] ?? 'Unknown';
$server = $data['server'] ?? -1;
$server_str = str_pad($server, 2, '0', STR_PAD_LEFT);
$page_title = "Онлайн [{$server_str}]{$nickname}";

$summary = $data['summary'] ?? [];
$days = $data['days'] ?? [];
$firstDate = $data['firstDate'] ?? '';
$lastDate = $data['lastDate'] ?? '';
$daysCount = $data['daysCount'] ?? count($days);
$daysCountStr = plural($daysCount, [ 'день', 'дня', 'дней' ], true);

function formatNumber($number) {
    return number_format($number, 0, '.', ' ');
}

function formatTime($seconds) {
    if ($seconds === 0) {
        return "Не заходил(а)";
    }
    $hours = floor($seconds / 3600);
    $minutes = floor(($seconds % 3600) / 60);
    $seconds = $seconds % 60;
    
    if ($hours > 0 || $minutes > 0) {
        return "{$hours} ч. {$minutes} м.";    
    }
    return "{$hours} ч. {$minutes} м. {$seconds} с.";
}

function getOnlineColor($online) {
    if ($online >= 14400) {
        return '#4CAF50';
    } elseif ($online >= 7200) {
        return '#FFC107';
    } elseif ($online >= 3600) {
        return '#FF9800';
    } else {
        return '#F44336';
    }
}

function getReportColor($reports) {
    if ($reports === 0) {
        return '#F44336';
    } elseif ($reports > 100) {
        return '#4CAF50';
    } elseif ($reports > 50) {
        return '#FFC107';
    } elseif ($reports > 25) {
        return '#FF9800';
    } else {
        return '#F44336';
    }
}

function formatReports($reports) {
    if ($reports === 0) {
        return "Нет ответов";
    }
    return (string)$reports;
}

function formatAvgTime($seconds) {
    if ($seconds === 0) {
        return "0 ч./дн.";
    }
    $hours = round($seconds / 3600);
    return "{$hours} ч./дн.";
}

function formatAvgReports($reports) {
    if ($reports === 0) {
        return "0 отв./дн.";
    }
    return "{$reports} отв./дн.";
}

function formatDate($date_str) {
    $months = [
        1 => 'января', 2 => 'февраля', 3 => 'марта', 4 => 'апреля',
        5 => 'мая', 6 => 'июня', 7 => 'июля', 8 => 'августа',
        9 => 'сентября', 10 => 'октября', 11 => 'ноября', 12 => 'декабря'
    ];
    
    $date_parts = explode('.', $date_str);
    if (count($date_parts) === 3) {
        $day = (int)$date_parts[0];
        $month = (int)$date_parts[1];
        $year = (int)$date_parts[2];
        
        if (isset($months[$month])) {
            return "{$day} {$months[$month]} {$year}";
        }
    }
    
    return $date_str;
}

R::selectDatabase("arizona_auth");
$servers = R::findAll("servers");

function getServerName($server_id) {
    global $servers;

    foreach ($servers as $server) {
        if ($server->number == $server_id) {
            return $server->name;
        }
    }

    return "Server {$server_id}";
}

$server_name = getServerName($server);

usort($days, function($a, $b) {
    $date_a = $a['day'] ?? '';
    $date_b = $b['day'] ?? '';
    
    $parts_a = explode('.', $date_a);
    $parts_b = explode('.', $date_b);
    
    $timestamp_a = 0;
    $timestamp_b = 0;
    
    if (count($parts_a) === 3) {
        $timestamp_a = mktime(0, 0, 0, (int)$parts_a[1], (int)$parts_a[0], (int)$parts_a[2]);
    }
    if (count($parts_b) === 3) {
        $timestamp_b = mktime(0, 0, 0, (int)$parts_b[1], (int)$parts_b[0], (int)$parts_b[2]);
    }
    
    return $timestamp_a - $timestamp_b;
});

$total_online = 0;
$total_reports = 0;
$days_with_data = 0;
foreach ($days as $day) {
    $total_online += $day['online'] ?? -1;
    $total_reports += $day['report'] ?? -1;
    $days_with_data++;
}
$avg_online = $days_with_data > 0 ? round($total_online / $days_with_data) : 0;
$avg_reports = $days_with_data > 0 ? round($total_reports / $days_with_data) : 0;
$avg_online_color = getOnlineColor($avg_online);
$avg_reports_color = getReportColor($avg_reports);

$days_content = "<table class='days-table' id='daysTable'>
    <thead>
        <tr>
            <th class='sortable' onclick='sortTable(0)'>День <span class='sort-icon'></span></th>
            <th class='sortable' onclick='sortTable(1)'>Онлайн <span class='sort-icon'></span></th>
            <th class='sortable' onclick='sortTable(2)'>Репорты <span class='sort-icon'></span></th>
        </tr>
    </thead>
    <tbody>";

foreach ($days as $index => $day) {
    $day_date = $day['day'] ?? '';
    $day_online = $day['online'] ?? -1;
    $day_reports = $day['report'] ?? -1;
    $day_weekday = $day['weekday'] ?? '';
    $online_color = getOnlineColor($day_online);
    $online_time = formatTime($day_online);
    $report_color = getReportColor($day_reports);
    $report_text = formatReports($day_reports);
    
    $date_parts = explode('.', $day_date);
    $timestamp = 0;
    if (count($date_parts) === 3) {
        $timestamp = mktime(0, 0, 0, (int)$date_parts[1], (int)$date_parts[0], (int)$date_parts[2]);
    }
    
    $formatted_date = formatDate($day_date);
    
    $days_content .= "<tr data-timestamp='{$timestamp}'>
        <td>{$formatted_date} <span class='weekday'>({$day_weekday})</span></td>
        <td style='color: {$online_color};' data-seconds='{$day_online}'>{$online_time}</td>
        <td style='color: {$report_color};' data-reports='{$day_reports}'>{$report_text}</td>
    </tr>";
}

$days_content .= "</tbody></table>";

$hours_ago = floor((time() - filemtime($file_path)) / 3600);

if ($hours_ago > 0) {
    $footer_text = "Информация хранится 24 часа (прошло: {$hours_ago} ч.)";
} else {
    $footer_text = "Информация хранится 24 часа (прошло менее часа)";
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
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        html, body {
            height: 100%;
            overflow: hidden;
        }
        body {
            background-color: #0E1015;
            color: #eee;
            font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
            line-height: 1.4;
            display: flex;
            flex-direction: column;
        }
        a {
            color: inherit;
            text-decoration: underline;
        }
        a:hover {
            color: #4a7cff;
        }
        .header {
            background-color: #1a1a1a;
            border-bottom: 1px solid #333;
            padding: 20px;
            position: sticky;
            top: 0;
            z-index: 100;
        }
        .header-content {
            max-width: 1400px;
            margin: 0 auto;
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 20px;
        }
        .header-left {
            flex: 1;
        }
        .header-title {
            font-size: 24px;
            font-weight: 700;
            color: #fff;
            margin-bottom: 8px;
        }
        .header-subtitle {
            font-size: 14px;
            color: #888;
        }
        .header-right {
            display: flex;
            align-items: center;
        }
        .download-btn {
            background-color: #6099FF;
            color: #eee;
            padding: 8px 16px;
            text-decoration: none;
            border-radius: 4px;
            font-size: 13px;
            font-weight: bold;
            transition: all 0.1s;
            display: inline-block;
        }
        .download-btn:hover {
            background-color: rgb(70, 137, 253);
            color: #fff;
        }
        .main-wrapper {
            flex: 1;
            display: flex;
            flex-direction: column;
            overflow: hidden;
        }
        .container {
            max-width: 1400px;
            width: 100%;
            margin: 0 auto;
            padding: 20px;
            display: flex;
            gap: 20px;
            flex: 1;
            overflow: hidden;
        }
        .left-column {
            flex: 1;
            background-color: #1a1a1a;
            border: 1px solid #333;
            border-radius: 5px;
            padding: 20px;
            display: flex;
            flex-direction: column;
            overflow: hidden;
        }
        .left-column-content {
            flex: 1;
            min-height: 0;
            overflow-y: auto;
            padding-right: 5px;
            scrollbar-width: thin;
            scrollbar-color: #444 transparent;
        }
        .left-column-content::-webkit-scrollbar {
            width: 6px;
        }
        .left-column-content::-webkit-scrollbar-track {
            background: transparent;
        }
        .left-column-content::-webkit-scrollbar-thumb {
            background: #444;
            border-radius: 3px;
        }
        .left-column-content::-webkit-scrollbar-thumb:hover {
            background: #555;
        }
        .right-column {
            width: 350px;
            background-color: #1a1a1a;
            border: 1px solid #333;
            border-radius: 5px;
            padding: 20px;
            display: flex;
            flex-direction: column;
            overflow: hidden;
        }
        .right-column-content {
            flex: 1;
            min-height: 0;
            overflow-y: auto;
            padding-right: 5px;
            scrollbar-width: thin;
            scrollbar-color: #444 transparent;
        }
        .right-column-content::-webkit-scrollbar {
            width: 6px;
        }
        .right-column-content::-webkit-scrollbar-track {
            background: transparent;
        }
        .right-column-content::-webkit-scrollbar-thumb {
            background: #444;
            border-radius: 3px;
        }
        .right-column-content::-webkit-scrollbar-thumb:hover {
            background: #555;
        }
        .section-title {
            font-size: 18px;
            font-weight: 600;
            color: #fff;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 1px solid #333;
        }
        .days-table {
            width: 100%;
            border-collapse: collapse;
        }
        .days-table thead {
            position: sticky;
            top: 0;
            background-color: #1a1a1a;
            z-index: 10;
        }
        .days-table th {
            padding: 12px 15px;
            text-align: left;
            font-weight: 600;
            color: #fff;
            border-bottom: 2px solid #333;
            cursor: pointer;
            user-select: none;
        }
        .days-table th:hover {
            background-color: rgba(255, 255, 255, 0.05);
        }
        .sort-icon {
            margin-left: 5px;
            color: #888;
            font-size: 12px;
        }
        .days-table td {
            padding: 12px 15px;
            border-bottom: 1px solid #2a2a2a;
        }
        .days-table tr:hover {
            background-color: rgba(255, 255, 255, 0.03);
        }
        .weekday {
            color: #888;
            font-weight: 400;
            font-size: 13px;
        }
        .summary-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 10px 0;
            border-bottom: 1px solid #2a2a2a;
        }
        .summary-item:last-child {
            border-bottom: none;
        }
        .summary-label {
            color: #aaa;
            font-size: 14px;
        }
        .summary-value {
            color: #fff;
            font-weight: 600;
            font-size: 15px;
        }
        .summary-value.highlight {
            color: #6099FF;
            font-size: 18px;
        }
        .footer {
            text-align: center;
            color: #888;
            font-size: 14px;
            padding: 20px;
        }
        @media (max-width: 768px) {
            html, body {
                height: auto;
                overflow: visible;
            }
            body {
                display: block;
            }
            .header {
                padding: 12px 15px;
            }
            .header-title {
                font-size: 18px;
                margin-bottom: 4px;
            }
            .header-subtitle {
                font-size: 12px;
            }
            .download-btn {
                padding: 6px 12px;
                font-size: 12px;
            }
            .main-wrapper {
                flex: none;
                display: block;
                overflow: visible;
            }
            .container {
                flex-direction: column;
                flex: none;
                overflow: visible;
                padding: 12px;
                gap: 12px;
            }
            .left-column {
                flex: none;
                display: block;
                overflow: visible;
                margin-bottom: 12px;
                padding: 12px;
                order: 2;
            }
            .left-column-content {
                flex: none;
                min-height: auto;
                overflow: visible;
            }
            .section-title {
                font-size: 14px;
                margin-bottom: 10px;
                padding-bottom: 8px;
            }
            .days-table th {
                padding: 8px 10px;
                font-size: 12px;
            }
            .days-table td {
                padding: 8px 10px;
                font-size: 12px;
            }
            .weekday {
                font-size: 11px;
            }
            .right-column {
                width: 100%;
                flex: none;
                display: block;
                overflow: visible;
                position: relative;
                top: 0;
                padding: 12px;
                order: 1;
            }
            .right-column-content {
                flex: none;
                min-height: auto;
                overflow: visible;
            }
            .summary-item {
                padding: 6px 0;
            }
            .summary-label {
                font-size: 12px;
            }
            .summary-value {
                font-size: 13px;
            }
            .summary-value.highlight {
                font-size: 15px;
            }
            .footer {
                padding: 12px;
                font-size: 12px;
            }
        }
    </style>
</head>
<body>
    <div class='header'>
        <div class='header-content'>
            <div class='header-left'>
                <div class='header-title'>{$page_title}</div>
                <div class='header-subtitle'>{$server_name} • Период: {$daysCountStr}</div>
            </div>
            <div class='header-right'>
                <a href='/tech/online?id={$report_id}&download' class='download-btn'>Экспорт в JSON</a>
            </div>
        </div>
    </div>

    <div class='main-wrapper'>
        <div class='container'>
            <div class='left-column'>
                <div class='section-title'>Статистика по дням</div>
                <div class='left-column-content'>
                    {$days_content}
                </div>
            </div>

            <div class='right-column'>
                <div class='section-title'>Сводка</div>
                <div class='right-column-content'>
            <div class='summary-item'>
                <div class='summary-label'>Онлайн</div>
                <div class='summary-value'>
                    <span class='highlight'>" . formatTime($summary['online'] ?? -1) . "</span>
                    <span style='color: {$avg_online_color};'> (~" . formatAvgTime($avg_online) . ")</span>
                </div>
            </div>
            <div class='summary-item'>
                <div class='summary-label'>Репорты</div>
                <div class='summary-value'>
                    <span>" . formatNumber($summary['reports'] ?? -1) . " отв.</span>
                    <span style='color: {$avg_reports_color};'> (~" . formatAvgReports($avg_reports) . ")</span>
                </div>
            </div>
            <div class='summary-item'>
                <div class='summary-label'>Баны</div>
                <div class='summary-value'>" . formatNumber($summary['bans'] ?? -1) . "</div>
            </div>
            <div class='summary-item'>
                <div class='summary-label'>Джайлы</div>
                <div class='summary-value'>" . formatNumber($summary['jails'] ?? -1) . "</div>
            </div>
            <div class='summary-item'>
                <div class='summary-label'>Варны</div>
                <div class='summary-value'>" . formatNumber($summary['warns'] ?? -1) . "</div>
            </div>
            <div class='summary-item'>
                <div class='summary-label'>Кики</div>
                <div class='summary-value'>" . formatNumber($summary['kicks'] ?? -1) . "</div>
            </div>
            <div class='summary-item'>
                <div class='summary-label'>Получение AZP</div>
                <div class='summary-value'>" . formatNumber($summary['azps'] ?? -1) . "</div>
            </div>
            <div class='summary-item'>
                <div class='summary-label'>Разбаны</div>
                <div class='summary-value'>" . formatNumber($summary['unbans'] ?? -1) . "</div>
            </div>
            <div class='summary-item'>
                <div class='summary-label'>Муты</div>
                <div class='summary-value'>" . formatNumber($summary['mutes'] ?? -1) . "</div>
            </div>
            <div class='summary-item'>
                <div class='summary-label'>Муты репорта</div>
                <div class='summary-value'>" . formatNumber($summary['repmutes'] ?? -1) . "</div>
            </div>
            <div class='summary-item'>
                <div class='summary-label'>Сообщений в АО</div>
                <div class='summary-value'>" . formatNumber($summary['aos'] ?? -1) . "</div>
            </div>
            <div class='summary-item'>
                <div class='summary-label'>Сообщений в ПМ</div>
                <div class='summary-value'>" . formatNumber($summary['pms'] ?? -1) . "</div>
            </div>
            <div class='summary-item'>
                <div class='summary-label'>Слежек за игроками</div>
                <div class='summary-value'>" . formatNumber($summary['recons'] ?? -1) . "</div>
            </div>
                </div>
            </div>
        </div>
    </div>

    <div class='footer'>{$footer_text}</div>

    <script>
        let sortDirection = [1, 1, 1];
        
        document.addEventListener('DOMContentLoaded', function() {
            const table = document.getElementById('daysTable');
            if (table) {
                const icon = table.querySelector('th .sort-icon');
                if (icon) {
                    icon.textContent = '↑';
                }
            }
        });
        
        function sortTable(columnIndex) {
            const table = document.getElementById('daysTable');
            const tbody = table.querySelector('tbody');
            const rows = Array.from(tbody.querySelectorAll('tr'));
            
            sortDirection[columnIndex] *= -1;
            
            rows.sort((a, b) => {
                let aValue, bValue;
                
                if (columnIndex === 0) {
                    aValue = parseInt(a.getAttribute('data-timestamp'));
                    bValue = parseInt(b.getAttribute('data-timestamp'));
                } else if (columnIndex === 1) {
                    aValue = parseInt(a.cells[1].getAttribute('data-seconds'));
                    bValue = parseInt(b.cells[1].getAttribute('data-seconds'));
                } else {
                    aValue = parseInt(a.cells[2].getAttribute('data-reports'));
                    bValue = parseInt(b.cells[2].getAttribute('data-reports'));
                }
                
                return (aValue - bValue) * sortDirection[columnIndex];
            });
            
            rows.forEach(row => tbody.appendChild(row));
            
            table.querySelectorAll('th .sort-icon').forEach((icon, idx) => {
                if (idx === columnIndex) {
                    icon.textContent = sortDirection[columnIndex] === 1 ? '↑' : '↓';
                } else {
                    icon.textContent = '';
                }
            });
        }
    </script>
</body>
</html>";

header("Content-Type: text/html");
exit($html);


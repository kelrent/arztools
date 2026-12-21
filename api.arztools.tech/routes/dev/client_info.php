<?php
$log_id = filter_input(INPUT_GET, "id");
if (!is_string($log_id) || strlen($log_id) !== 64) {
    sendResponse(false, 400, "ID лога указан неверно или не указан вообще", [], JSON_DEFAULT_FLAGS, 400);
}

R::selectDatabase("arizona_tools");
$buginfo = R::findOne("appeals", "url_code = ?", [$log_id]);
if (!$buginfo) {
    sendResponse(false, 404, "Данный лог не найден. Проверьте правильность введенных данных", [], JSON_DEFAULT_FLAGS, 404);
}

$info = json_decode($buginfo->info, true);
if (!is_array($info)) {
    sendResponse(false, 500, "Ошибка декодирования информации", [], JSON_DEFAULT_FLAGS, 500);
}

$content = "";

function displayFileSection($title, $data, $hl = true)
{
    global $content;
    $content .= "<h3>{$title}</h3>";
    if (empty($data)) {
        $content .= "<pre class='disabled'>Нет информации</pre>";
    } else {
        $data = urldecode($data);
        $lines = preg_split("/\s{2,}/", $data);
        if ($hl) {
            foreach ($lines as &$line) {
                if (preg_match("/(Arizona Tools|arztools)/i", $line)) {
                    $line = "<span class='highlight'>{$line}</span>";
                }
            }
        }
        $content .= "<pre>" . implode("\n", $lines) . "</pre>";
    }
}

$content .= "<h3>Информация о клиенте:</h3>";
$content .= "<pre>" . implode("<br>", [
    "- Пользователь: " . htmlspecialchars($info["nick"]),
    "- Сервер: " . htmlspecialchars($info["server"]),
    "- Номер версии: " . htmlspecialchars($info["build"]) . ($info["beta"] == "true" ? " (βeta)" : ""),
    "- Директория игры: " . htmlspecialchars($info["dir"]),
    "- Параметры запуска: " . htmlspecialchars($info["load_string"]),
    "- Процессор: " . htmlspecialchars($info["cpu"] ?? "N\A"),
    "- Видеокарта: " . htmlspecialchars($info["gpu"] ?? "N\A"),
    "- Оперативная память: " . htmlspecialchars($info["memory"] ?? "N\A"),
    "- Разрешение экрана: " . htmlspecialchars($info["resolution"]),
    "- Аптайм gta_sa.exe: " . htmlspecialchars($info["playtime"]) . " sec.",
    "- Лог был отправлен: " . htmlspecialchars($buginfo->timestamp)
]) . "</pre>";

displayFileSection("Файлы из корневой директории / ASI-Плагины", $info["asi"]);
displayFileSection("Файлы из папки CLEO", $info["cleo"]);
displayFileSection("Файлы из папки SAMPFUNCS", $info["sf"]);
displayFileSection("Файлы из папки MOONLOADER", $info["moon"]);
displayFileSection("moonloader.log", $info["log"]);
displayFileSection("crash.log", $info["crashlog"], false);

$content = "<!DOCTYPE html>
<html lang='ru'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Техническая информация</title>
    <link rel='icon' type='image/svg+xml' href='https://api.arztools.tech/img/logo.svg'>
    <style>
        body {
            background-color: #0E1015;
            color: #eee;
            font-family: Consolas, monospace;
            margin: 15px;
        }
        h3 {
            color: #6099FF;
            text-transform: uppercase;
            margin-bottom: 5px;
        }
        pre {
            color: #eee;
            margin-top: 0;
            margin-left: 10px;
            font-size: 14px;
            white-space: pre-wrap;
        }
        .highlight {
            color: yellow;
        }
        .disabled {
            opacity: 0.5;
        }
    </style>
</head>
<body>
    {$content}
</body>
</html>";

header("Content-Type: text/html");
exit($content);
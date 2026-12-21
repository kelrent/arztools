<?php
$project = filter_input(INPUT_GET, "p");

if ( !isset($project) || !in_array($project, [ "arizona", "rodina", "arizona_mobile" ]) ) {
    sendResponse(false, 403, "Доступ запрещён", [], JSON_DEFAULT_FLAGS, 403);
}

$project_dir = STORAGE_DIR . "/tools/" . $project;
$temp_path = sys_get_temp_dir() . "/{$project}_archive.zip";

$luac_url = "https://pc.az-ins.com/resource/scripts/tools/{$project}/arztools.luac";
$actual_luac = fetchRemoteFile($luac_url);
if ($actual_luac !== null) {
    switch ($project) {
        case "arizona_mobile":
            @file_put_contents("{$project_dir}/arztools.luac", $actual_luac);
            break;
        default:
            @file_put_contents("{$project_dir}/moonloader/arztools.luac", $actual_luac);
            break;
    }
}

if (!zipFolder($project_dir, $temp_path)) {
    sendResponse(false, 500, "Ошибка загрузки", [], JSON_DEFAULT_FLAGS, 500);
}

header('Content-Type: application/zip');
header('Content-Disposition: attachment; filename="' . basename($temp_path) . '"');
header('Content-Length: ' . filesize($temp_path));

readfile($temp_path);
unlink($temp_path);
exit;
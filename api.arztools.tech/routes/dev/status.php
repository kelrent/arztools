<?php
$data = [];

// Server uptime:
$raw_uptime = (string) shell_exec("uptime");
preg_match("/up\s+(.*?),\s+\d+\suser/", $raw_uptime, $uptime_match);
$data["uptime"] = $uptime_match[1] ?? "N/A";

// Average CPU load:
$processes_count = (int) trim((string) shell_exec("ps aux | wc -l"));
$cpu_cores_count = (int) trim((string) shell_exec("nproc"));
preg_match("/load average: ([\d\.]+),\s*([\d\.]+),\s*([\d\.]+)/", $raw_uptime, $load_match);
$cpu_avg_load = $load_match[1] ? round(($load_match[1] / max($cpu_cores_count, 1)) * 100) : "N/A";
$data["cpu_load"] = "{$cpu_avg_load}% ({$processes_count} processes)";

// Memory (RAM):
$raw_memory = file_get_contents("/proc/meminfo");
preg_match("/MemTotal:\s+(\d+)/", $raw_memory, $mem_total_match);
preg_match("/MemAvailable:\s+(\d+)/", $raw_memory, $mem_avail_match);
$mem_total_mb = isset($mem_total_match[1]) ? round($mem_total_match[1] / 1024) : 0;
$mem_avail_mb = isset($mem_avail_match[1]) ? round($mem_avail_match[1] / 1024) : 0;
$mem_used_mb = max($mem_total_mb - $mem_avail_mb, 0);
$mem_percent = $mem_total_mb > 0 ? round(($mem_used_mb / $mem_total_mb) * 100) : 0;
$data["memory"] = "{$mem_used_mb}/{$mem_total_mb} MB ({$mem_percent}%)";

// Disk:
$disk_total_gb = round(disk_total_space("/") / 1024 / 1024 / 1024, 2);
$disk_free_gb = round(disk_free_space("/") / 1024 / 1024 / 1024, 2);
$disk_used_gb = max($disk_total_gb - $disk_free_gb, 0);
$disk_percent = $disk_total_gb > 0 ? round(($disk_used_gb / $disk_total_gb) * 100) : 0;
$data["disk"] = "{$disk_used_gb}/{$disk_total_gb} GB ({$disk_percent}%)";

// Date & Time:
$now = new DateTime();
$data["datetime"] = $now->format("Y-m-d H:i:s");

// System:
$data["os"] = getOSInfo();

// PHP:
$data["php"] = extractVersion(PHP_VERSION);

// Nginx:
$data["nginx"] = extractVersion(shell_exec("nginx -v 2>&1"));

// Database:
try {
    $pdo = \R::getDatabaseAdapter()->getDatabase()->getPDO();

    $threads = $pdo->query("SHOW STATUS LIKE 'Threads_connected'")->fetch(PDO::FETCH_ASSOC);
    $threads_connected = (int) ($threads["Value"] ?? 0);

    $uptime = $pdo->query("SHOW GLOBAL STATUS LIKE 'Uptime'")->fetch(PDO::FETCH_ASSOC);
    $queries = $pdo->query("SHOW GLOBAL STATUS LIKE 'Queries'")->fetch(PDO::FETCH_ASSOC);

    $uptime_sec = (int) ($uptime["Value"] ?? 1);
    $total_queries = (int) ($queries["Value"] ?? 0);
    $queries_per_sec = $uptime_sec > 0 ? round($total_queries / $uptime_sec, 2) : 0;

    $data["database"] = [
        "mysql" => extractVersion($pdo->getAttribute(PDO::ATTR_SERVER_VERSION)),
        "connections" => $threads_connected,
        "queries_per_second" => floor($queries_per_sec)
    ];
} catch (\Exception $e) {
    $err_msg = $e->getMessage();
    $data["database"] = "N/A ({$err_msg})";
}

// Location:
$data["server_location"] = SERVER_LOCATION;

sendResponse(true, 0, "Operating", $data, JSON_DEFAULT_FLAGS | JSON_PRETTY_PRINT);

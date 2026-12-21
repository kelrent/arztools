<?php
function internal_error_handler(Throwable $error): void {
    static $handled = false;

    if ($handled) {
        return;
    }
    $handled = true;

    try {
        $timestamp = (new DateTimeImmutable())->format('d.m.Y H:i:s');
        $hash_code = bin2hex(random_bytes(10));
        $class = get_class($error);
        $uri = $_SERVER["REQUEST_URI"] ?? "N/A";
        $ip = $_SERVER["REMOTE_ADDR"] ?? "N/A";
        $agent = $_SERVER["HTTP_USER_AGENT"] ?? "N/A";
        $params = $_POST ?: $_GET ?: [];
        $file = $error->getFile();
        $line = $error->getLine();
        $trace = $error->getTraceAsString();
        $message = $error->getMessage();

        if (str_contains($message, "Could not connect to database")) {
            throw new Exception($message);
        }

        $json_info = json_encode([
            "hash" => $hash_code,
            "uri" => $uri,
            "source" => "{$ip} ({$agent})",
            "params" => $params,
            "error" => [
                "file" => "{$file}({$line})",
                "message" => $message,
                "trace" => $trace
            ]
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);

        $log_entry = "[{$timestamp}] {$class}: {$json_info}\n";
        error_log($log_entry, 3, "/var/www/www-root/data/api.arztools.tech/logs/php-errors.log");

        $response = json_encode([
            "status" => false,
            "error" => 500,
            "message" => "Ошибка на стороне сервера, сообщите разработчикам",
            "data" => ["code" => $hash_code]
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

        header("Content-Type: application/json");
        http_response_code(500);
        echo $response;
    } catch (Throwable $e) {
        header("Content-Type: application/json");
        http_response_code(500);
        echo json_encode([
            "status" => false,
            "error" => 500,
            "message" => "Критическая ошибка на стороне сервера, сообщите разработчикам",
            "data" => [
                "file" => $e->getFile(),
                "message" => $e->getMessage(),
                "trace" => $e->getTraceAsString()
            ]
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
    exit;
}

<?php
function checkAdminFromLogs($nick, $server) {
    $url = "https://logs.shinoa.tech/api/v1/other/getAdmins?server={$server}&id={$nick}&type=admins";
    $headers = [ 
        "Accept: application/json",
        "Authorization: Bearer " . SHINOA_TOKEN
    ];

    $ch = curl_init();
    curl_setopt_array($ch, [
        CURLOPT_URL => $url,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 5,
        CURLOPT_CONNECTTIMEOUT => 2,
        CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4
    ]);

    $response = curl_exec($ch);
    $curlErr = curl_error($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

    if ($response === false) {
        return [
            "error" => [
                "code" => 400,
                "message" => "Ошибка CURL: {$curlErr}"
            ]
        ];
    }

    if ($httpCode !== 200) {
        return [
            "error" => [
                "code" => $httpCode ?? -1,
                "message" => "API вернул код " . ($httpCode ?? -1) . " (" . ($httpCode ? getHttpStatusMessage($httpCode) : "Unknown") . ")"
            ]
        ];
    }

    $data = json_decode($response, true);
    if (!is_array($data) || !isset($data["data"][0])) {
        return [
            "error" => [
                "code" => 502,
                "message" => "Неверный формат ответа от API",
                "received" => $response
            ]
        ];
    }

    $admin = $data["data"][0];
    if (isset($admin["level"]) && $admin["level"] > 0) {
        return $admin;
    }

    return [
        "error" => [
            "code" => 0,
            "message" => "Пользователь не администратор",
            "received" => $data
        ]
    ];
}

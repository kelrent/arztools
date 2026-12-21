<?php
if (!isRequestFromLocalhost()) {
    sendResponse(false, 1, "Доступ запрещён");
}

if (!extension_loaded("imap")) {
    sendResponse(false, 2, "Расширение IMAP не загружено");
}

$minutes = (int) @$_GET["minutes"];
if (!is_numeric($minutes) || $minutes <= 0) {
    sendResponse(false, 3, "Не указано количество минут");
}

$mail = imap_open("{imap.gmail.com:993/imap/ssl}INBOX", ACCEPT_MAIL, ACCEPT_PASSWORD);
if ($mail === false) {
    sendResponse(false, 4, "Не удалось подключится к сервису почты. Сообщите разработчику!");
}

$beginTime = strtotime("-{$minutes} minutes");
$newLetters = imap_search($mail, "SINCE " . date("d-M-Y", $beginTime));

if ($newLetters !== false && count($newLetters) > 0) {
    $overview = imap_fetch_overview($mail, implode(",", $newLetters), 0);
    $result = processLetters($overview, $mail);
    imap_close($mail);
    sendResponse(true, 0, "Успешно", $result);
} else {
    imap_close($mail);
    sendResponse(true, 0, "Нет новых писем");
}

function processLetters(array $overview, mixed $mail): array {
    global $beginTime;
    $result = [];

    foreach ($overview as $letter) {
        $missingField = false;

        foreach (["date", "from", "msgno"] as $field) {
            if (!property_exists($letter, $field)) {
                $missingField = true;
                break;
            }
        }

        if ($missingField) {
            continue;
        }

        $date = strtotime($letter->date);
        if ($date === false || $date <= $beginTime) {
            continue;
        }

        preg_match("/<([^>]+)>/", $letter->from, $matches);
        $sender = $matches[1] ?? $letter->from;

        $header = "(без темы)";
        if (property_exists($letter, "subject") && is_string($letter->subject)) {
            $header = iconv_mime_decode($letter->subject, 0, "UTF-8");
        }

        $rawBody = @imap_fetchbody($mail, $letter->msgno, 1);
        if ($rawBody === false) {
            continue;
        }
        $body = decodeBody($rawBody);

        array_unshift($result, [
            "sender" => $sender,
            "header" => $header,
            "date" => $date,
            "body" => $body
        ]);
    }

    return $result;
}

function decodeBody(string $body): string {
    $decodedBody = quoted_printable_decode($body);
    $encoding = mb_detect_encoding($decodedBody, ["UTF-8", "ISO-8859-1", "Windows-1251", "KOI8-R"], true);
    if ($encoding && $encoding !== "UTF-8") {
        $decodedBody = mb_convert_encoding($decodedBody, "UTF-8", $encoding);
    }

    return $decodedBody;
}
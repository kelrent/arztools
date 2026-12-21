<?php
chdir(__DIR__);
ini_set('max_execution_time', '10000');
set_time_limit(0);
ini_set('memory_limit', '2048M');
ignore_user_abort(true);
mb_internal_encoding('UTF-8');

require_once 'helpers/cronfunction.php';
require_once '../connection.php';
require_once '../public/assets/functions.php';

error_reporting(0);
ini_set('display_errors', 0);

$log_important_only = false;

function logMessage($message, $level = 'INFO') {
    global $log_important_only;
    if ($log_important_only && $level === 'INFO') return;
    $logFile = 'logs/leaders_cron.log';
    $timestamp = date('Y-m-d H:i:s');
    $logEntry = "[$timestamp] [$level] $message" . PHP_EOL;
    file_put_contents($logFile, $logEntry, FILE_APPEND | LOCK_EX);
}

function insertLog($idlead, $type, $date, $text) {
    global $DB;
    $DB->prepare("INSERT INTO `logspanel`(`idlead`, `type`, `date`, `text`) VALUES (?,?,?,?)")
        ->execute([$idlead, $type, $date, $text]);
}

function buildUrl($projectType, $server, $leaderNick, $dateNow, $pageNum = 1, $isDay = true) {
    $base = $projectType == 1 ? 'https://arizonarp.logsparser.info/' : 'https://rodina.logsparser.info/';
    $min = $isDay ? "$dateNow+00%3A00%3A00" : "$dateNow+12%3A00%3A01";
    $max = $isDay ? "$dateNow+12%3A00%3A00" : "$dateNow+23%3A59%3A59";
    $url = "{$base}?server_number={$server}&sort=desc&min_period={$min}&max_period={$max}&player={$leaderNick}&limit=1000";
    if ($pageNum > 1) $url .= "&page={$pageNum}";
    return $url;
}

$nowdate = date('Y-m-d H:i:s');
$leadersProcessed = 0;
$maxLeadersPerRun = 25;

logMessage('Скрипт leaders_cron.php запущен', 'SUCCESS');

$query = $DB->prepare(
    "SELECT * FROM `leaders` LEFT JOIN servers ON idServer = serverLeader 
     WHERE `leaders`.`active` = '1' AND `logupdate` < ? AND `servers`.`logs` = '1' LIMIT ?"
);
$query->execute([$nowdate, $maxLeadersPerRun]);
$leaders = $query->fetchAll();
logMessage('Найдено лидеров для обновления: ' . count($leaders));

if (!$leaders) {
    logMessage('Нет лидеров для обновления', 'SUCCESS');
    logMessage("Скрипт leaders_cron.php завершен успешно. Обработано лидеров: $leadersProcessed", 'SUCCESS');
    return;
}

logMessage('Начинаем обновление лидеров');
require_once 'helpers/glauth.php';
require_once 'helpers/aes.php';

$header = ['user-agent: Arizona Leaders/1.0 (arztools.tech)'];
$authArz = false;
$authRod = false;

foreach ($leaders as $leader) {
    $leaderNick = $leader['nickleader'];
    $server = $leader['serverIdInLogs'];
    $idlead = $leader['idlead'];
    $projectType = $leader['projectType'];
    logMessage("Обработка лидера: [$server]$leaderNick (ID: $idlead)");

    $totalSeconds = 0;
    $Lip = 0;
    $Rip = 0;
    $pageNum = 1;

    $isDay = date('H') >= 12;
    $dateNow = date('Y-m-d', strtotime($isDay ? 'today' : 'yesterday'));
    $nextUpdateTime = date('Y-m-d H:i:s', strtotime('+12 hours'));

    if ($projectType == 1) {
        $cookieFilePath = 'cookies/cookie-arizona.txt';
        if (!$authArz) {
            logMessage('Попытка авторизации в Arizona RP');
            $authArz = auth();
            logMessage($authArz ? 'Авторизация в Arizona RP успешна' : 'Ошибка авторизации в Arizona RP', $authArz ? 'INFO' : 'ERROR');
        }
        if (!$authArz) continue;
    } elseif ($projectType == 2) {
        $cookieFilePath = 'cookies/cookie-rodina.txt';
        if (!$authRod) {
            logMessage('Попытка авторизации в Rodina RP');
            $authRod = authRodina();
            logMessage($authRod ? 'Авторизация в Rodina RP успешна' : 'Ошибка авторизации в Rodina RP', $authRod ? 'INFO' : 'ERROR');
        }
        if (!$authRod) continue;
    } else {
        continue;
    }

    $url = buildUrl($projectType, $server, $leaderNick, $dateNow, $pageNum, $isDay);

    try {
        $DB->beginTransaction();
        logMessage("Начинаем обработку логов для лидера [$server]$leaderNick (ID: $idlead)");
        do {
            sleep(2);
            logMessage("Отправка запроса к URL: $url");
            $curl = curl_init($url);
            curl_setopt_array($curl, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_COOKIEFILE => $cookieFilePath,
                CURLOPT_COOKIEJAR => $cookieFilePath,
                CURLOPT_HEADER => true,
                CURLOPT_HTTPHEADER => $header,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4
            ]);
            $resranks = curl_exec($curl);

            $httpCode = curl_getinfo($curl, CURLINFO_HTTP_CODE);
            if (curl_errno($curl) || $httpCode != 200) {
                $error = curl_error($curl);
                logMessage("Ошибка curl запроса: $error, код: $httpCode", 'ERROR');
                throw new Exception("Curl request failed with error: $error Code: $httpCode");
            }

            logMessage("Получен ответ от сервера, код: $httpCode");
            if (mb_strpos($resranks, A_LOGS_USER) === false) {
                logMessage('Пользователь не найден в ответе, попытка повторной авторизации', 'WARNING');
                if ($projectType == 1 ? !auth() : !authRodina()) {
                    logMessage('Ошибка повторной авторизации', 'ERROR');
                    throw new Exception('Ошибка повторной авторизации');
                } else {
                    logMessage('Повторная авторизация успешна, повторяем запрос');
                    throw new Exception('Попытка повторной авторизации');
                }
            }

            $dom = new DOMDocument;
            libxml_use_internal_errors(true);
            $dom->loadHTML($resranks);
            libxml_clear_errors();
            $xpath = new DOMXPath($dom);
            $rows = $xpath->query('//tbody/tr');
            $rowCount = $rows->length;
            
            logMessage("Найдено строк в логах: $rowCount");

            foreach ($rows as $tr) {
                if (!($tr instanceof DOMElement)) continue;
                $tds = $tr->getElementsByTagName('td');
                if ($tds->length > 1) {
                    $date = trim($tds->item(0)->textContent);
                    $strlog = trim(strip_tags($tds->item(1)->textContent));
                    $fullstr = "$date $strlog";

                    if (mb_strpos($fullstr, 'вышел с сервера') !== false) {
                        preg_match('/время (игры|сессии): (\d{2}:\d{2}:\d{2})/', $fullstr, $matches);
                        if (!empty($matches[2])) $totalSeconds += timeToSeconds($matches[2]);
                    } elseif (mb_strpos($fullstr, 'Администратор ') !== false || mb_strpos($fullstr, 'Админ ') !== false) {
                        if (!(mb_strpos($fullstr, 'посмотрел статистику игрока') !== false ||
                              mb_strpos($fullstr, 'Скин: Админ') !== false ||
                              mb_strpos($fullstr, 'начал следить за') !== false ||
                              mb_strpos($fullstr, 'в инвентарь') !== false)) {
                            insertLog($idlead, 1, $date, $strlog);
                        }
                    } elseif (
                        mb_strpos($fullstr, 'Лидер ') !== false ||
                        mb_strpos($fullstr, 'Надзиратель ') !== false ||
                        mb_strpos($fullstr, ' продается ранг ') !== false ||
                        mb_strpos($fullstr, ' в ЧС фракции ') !== false ||
                        mb_strpos($fullstr, ' снял выговор ') !== false ||
                        mb_strpos($fullstr, ' дал выговор ') !== false ||
                        mb_strpos($fullstr, ' выдал похвалу ') !== false
                    ) {
                        insertLog($idlead, 2, $date, $strlog);
                    } elseif (
                        mb_strpos($fullstr, 'причина: перечисления в счет организации') !== false ||
                        mb_strpos($fullstr, 'снял со счета организации') !== false
                    ) {
                        insertLog($idlead, 3, $date, $strlog);
                    }
                    if ((mb_strpos($fullstr, 'вышел с сервера, время ') !== false && mb_strpos($fullstr, 'авторизация: Есть') !== false) || mb_strpos($fullstr, 'авторизовался на сервер') !== false) {
                        $ips = explode('&nbsp;', htmlentities(str_replace('I: ', '', trim(strip_tags($tds->item(3)->textContent)))));
                        $Lip = $ips[0] ?? 0;
                        $Rip = $ips[1] ?? 0;
                        insertLog($idlead, 5, $date, $strlog);
                    }
                }
            }
            $dom = null;

            if ($rowCount >= 1000) {
                $pageNum++;
                $url = buildUrl($projectType, $server, $leaderNick, $dateNow, $pageNum, $isDay);
            } else {
                $dateLog = $isDay ? date('Y-m-d 00:00:00') : date('Y-m-d 00:00:00', strtotime('yesterday'));
                $query = $DB->prepare("SELECT * FROM `logspanel` WHERE `idlead` = ? and `type` = '4' and `date` = ? LIMIT 1");
                $query->execute([$idlead, $dateLog]);
                $onl = $query->fetch();
                if (!$onl) {
                    insertLog($idlead, 4, $dateLog, $totalSeconds);
                } else {
                    $DB->prepare("UPDATE `logspanel` SET `text`=`text` + ? WHERE `idlead` = ? and `type` = '4' and `date` = ?")
                        ->execute([$totalSeconds, $idlead, $dateLog]);
                }

                if ($Lip && $Rip) {
                    $DB->prepare("UPDATE `leaders` SET `logupdate`= ?, `regIp` = ?, `lastIp` = ? WHERE `idlead` = ?")
                        ->execute([$nextUpdateTime, $Rip, $Lip, $idlead]);
                } else {
                    $DB->prepare("UPDATE `leaders` SET `logupdate`= ? WHERE `idlead` = ?")
                        ->execute([$nextUpdateTime, $idlead]);
                }
                break;
            }
        } while (true);
        $DB->commit();
        $leadersProcessed++;
        logMessage("Успешно обновлен лидер [$server]$leaderNick (ID: $idlead)");
    } catch (Exception $e) {
        $DB->rollBack();
        logMessage("Ошибка обновления лидера [$server]$leaderNick (ID: $idlead): " . $e->getMessage(), 'ERROR');
    }
}

logMessage("Скрипт leaders_cron.php завершен успешно. Обработано лидеров: $leadersProcessed/" . count($leaders), 'SUCCESS');
?>

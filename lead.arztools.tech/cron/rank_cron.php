<?
    chdir(dirname(__FILE__));

	ini_set('max_execution_time', '10000');
	set_time_limit(0);
    ini_set('memory_limit', '2048M');
	ignore_user_abort(true);
    mb_internal_encoding("UTF-8");
    
    require_once("helpers/simple_html_dom.php");
    require_once("helpers/cronfunction.php");

    require_once("../connection.php");
    require_once("../public/assets/functions.php");

    error_reporting(0);
    ini_set('display_errors', 0);

    $log_warnings_only = true;

    function logMessage($message, $level = 'INFO') {
        global $log_warnings_only;
        if ($log_warnings_only and $level === 'INFO') {
            return;
        }

        $logFile = 'logs/rank_cron.log';
        $timestamp = date('Y-m-d H:i:s');
        $logEntry = "[$timestamp] [$level] $message" . PHP_EOL;
        file_put_contents($logFile, $logEntry, FILE_APPEND | LOCK_EX);
    }

    $nowdate = date("Y-m-d H:i:s");
    $dateold = date('Y-m-d H:i:s', strtotime('-24 hours'));
    $logsCount = 0;
    
    logMessage("Скрипт rank_cron.php запущен. Время: $nowdate");

    require_once 'helpers/glauth.php'; 
    require_once "helpers/aes.php";

    $header = [ 'user-agent: Arizona Leaders/1.0 (arztools.tech)' ];
    $cookieFilePath = realpath('cookies/cookie-arizona.txt');

    $authArz = false;
    $authRod = false;

    $query = $DB->prepare("SELECT * FROM `fractions` ORDER BY `projectType` ASC, `idfrac` ASC");
    $query->execute();
    $allfracs = $query->fetchAll();
    logMessage("Загружено фракций: " . count($allfracs));
    
    $allservers = getAllServers();
    logMessage("Загружено серверов: " . count($allservers));

    foreach($allservers as $server) {
        if ($server["logs"]) {

            $numServer = $server["serverIdInLogs"];
            $IDServer = $server["idServer"];
            logMessage("Обработка сервера ID: $IDServer, номер в логах: $numServer");

            $query = $DB->prepare("SELECT * FROM `rankshistory` WHERE `idServer` = '$IDServer' ORDER BY `datetimeChange` DESC LIMIT 1");
            $query->execute();
            $ranklog = $query->fetchAll();

            $lastDateUpdate =  $dateold;  

            if (!empty($ranklog)) {
                if ((strtotime($ranklog[0]["datetimeChange"]) - strtotime($nowdate)) / 3600 <= 24) {
                    $lastDateUpdate = $ranklog[0]["datetimeChange"];
                    logMessage("Последнее обновление для сервера $IDServer: $lastDateUpdate");
                }
            } else {
                logMessage("Нет предыдущих записей для сервера $IDServer, используем дату: $lastDateUpdate");
            }

            if ($server["projectType"] == 1) {

                $cookieFilePath = 'cookies/cookie-arizona.txt';

                if (!$authArz) {
                    logMessage("Попытка авторизации в Arizona RP");
                    $authArz = auth();
                    if ($authArz) {
                        logMessage("Авторизация в Arizona RP успешна");
                    } else {
                        logMessage("Ошибка авторизации в Arizona RP", "ERROR");
                    }
                }

                if ($authArz) {
                    $url = "https://arizonarp.logsparser.info/?server_number=$numServer&type%5B%5D=fraction_sale_rank&type%5B%5D=invite&type%5B%5D=giverank&type%5B%5D=uninvite&sort=asc&min_period=".urlencode(date("Y-m-d H:i:s", strtotime($lastDateUpdate) + 1))."&max_period=".urlencode($nowdate) . "&limit=1000";
                    logMessage("URL запроса Arizona RP: $url");
                } else {
                    logMessage("Ошибка авторизации Аризона РП", "ERROR");
                    continue;
                }
            } elseif ($server["projectType"] == 2) {

                $cookieFilePath = 'cookies/cookie-rodina.txt';

                if (!$authRod) {
                    logMessage("Попытка авторизации в Rodina RP");
                    $authRod = authRodina();
                    if ($authRod) {
                        logMessage("Авторизация в Rodina RP успешна");
                    } else {
                        logMessage("Ошибка авторизации в Rodina RP", "ERROR");
                    }
                }

                if ($authRod) {
                    $url = "https://rodina.logsparser.info/?server_number=$numServer&type%5B%5D=fraction_sale_rank&type%5B%5D=invite&type%5B%5D=giverank&type%5B%5D=uninvite&sort=asc&min_period=".urlencode(date("Y-m-d H:i:s", strtotime($lastDateUpdate) + 1))."&max_period=".urlencode($nowdate) . "&limit=1000";
                    logMessage("URL запроса Rodina RP: $url");
                } else {
                    logMessage("Ошибка авторизации Родина РП", "ERROR");
                    continue;
                }
            }

            $curl = curl_init($url);
            curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($curl, CURLOPT_COOKIEFILE, $cookieFilePath);
            curl_setopt($curl, CURLOPT_COOKIEJAR, $cookieFilePath);
            curl_setopt($curl, CURLOPT_HEADER, true);
            curl_setopt($curl, CURLOPT_HTTPHEADER, $header);
            curl_setopt($curl, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
            $resranks = curl_exec($curl);

            if (!curl_errno($curl)) {
                if (curl_getinfo($curl, CURLINFO_HTTP_CODE) == 200) {
                    logMessage("Успешный запрос к серверу $IDServer, получен ответ 200");
                    if (!mb_strpos($resranks, A_LOGS_USER)) {
                        logMessage("Ошибка: пользователь не найден в ответе, попытка повторной авторизации", "WARNING");
                        if (!auth()) {
                            logMessage("Ошибка повторной авторизации", "ERROR");
                            exit("Ошибка повторной авторизации");
                        } else {
                            logMessage("Повторная авторизация успешна, пропускаем сервер $IDServer");
                            continue;
                        }
                    }

                    $rankInviteIgnor = false;

                    $dom = new DOMDocument;

                    libxml_use_internal_errors(true);
                    $dom->loadHTML($resranks);
                    libxml_clear_errors();

                    $xpath = new DOMXPath($dom);

                    $rows = $xpath->query('//tbody/tr');
                    logMessage("Найдено строк в логах: " . $rows->length);

                    foreach ($rows as $tr) {
                        if (!($tr instanceof DOMElement)) {
                            continue;
                        }
                        $tds = $tr->getElementsByTagName('td');
                        
                        if ($tds->length > 1) {
                            $date = trim($tds->item(0)->textContent); 
                            $strlog = trim(strip_tags($tds->item(1)->textContent)); 
                            $idfrac = 0;
                            if (mb_strpos($strlog, "изменил ранг игрока")) {
                                preg_match('/Лидер (\w+) изменил ранг игрока (\w+) в организации (.*) с (\d+) на (\d+)/', $strlog, $matches);
                                if (!empty($matches)) {
                                    $leader = $matches[1];
                                    $player = $matches[2];
                                    $organization = $matches[3];
                                    $oldRank = $matches[4];
                                    $newRank = $matches[5];
                                    $rank = "$oldRank => $newRank";
                                    $type = "GIVERANK";
                                    if ($leader == $player) {
                                        $type = "WBOOK";
                                    }
                                    foreach($allfracs as $f) {
                                        if ($f["logpars"] == $organization) {
                                            $idfrac = $f["idfrac"];
                                            break;
                                        }
                                    }
                                    $query = $DB->prepare("INSERT INTO `rankshistory`(`datetimeChange`, `idServer`, `nickLeader`, `nickPlayer`, `idFraction`, `rankChange`, `type`) VALUES (?,?,?,?,?,?,?)");
                                    $query->execute([$date, $IDServer, $leader, $player, $idfrac, $rank, $type]);
                                    $logsCount++;
                                }
                            } elseif (mb_strpos($strlog, "принял игрока")) {
                                if ($rankInviteIgnor) {
                                    $rankInviteIgnor = false;
                                    continue;
                                }
                                preg_match('/Лидер(.*)принял игрока (\w+) в организацию (.*) на (\d+) ранг/', $strlog, $matches);
                                if (!empty($matches)) {
                                    $leader = !empty(trim($matches[1])) ? trim($matches[1]) : "Бот";
                                    $player = $matches[2];
                                    $organization = $matches[3];
                                    $newRank = $matches[4];
                                    $rank = "0 => $newRank";
                                    $type = "INVITE";
                                    foreach($allfracs as $f) {
                                        if ($f["logpars"] == $organization) {
                                            $idfrac = $f["idfrac"];
                                            break;
                                        }
                                    }
                                    $query = $DB->prepare("INSERT INTO `rankshistory`(`datetimeChange`, `idServer`, `nickLeader`, `nickPlayer`, `idFraction`, `rankChange`, `type`) VALUES (?,?,?,?,?,?,?)");
                                    $query->execute([$date, $IDServer, $leader, $player, $idfrac, $rank, $type]);
                                    $logsCount++;
                                }
                            } elseif (mb_strpos($strlog, "уволил игрока")) {
                                preg_match('/Лидер(.*)уволил игрока (\w+) из организации (.*), причина: (.*)/', $strlog, $matches);
                                if (!empty($matches)) {
                                    $leader = !empty(trim($matches[1])) ? trim($matches[1]) : "Бот";
                                    $player = $matches[2];
                                    $organization = $matches[3];
                                    $reason = ($leader == "Бот" ? "ПСЖ (бот)" : ($player == $leader ? "ПСЖ (/out)" : $matches[4]));
                                    $type = "UVAL";
                                    if ($leader == "Бот" or $leader == $player) {
                                        $type = "OUT";
                                    }
                                    foreach($allfracs as $f) {
                                        if ($f["logpars"] == $organization) {
                                            $idfrac = $f["idfrac"];
                                            break;
                                        }
                                    }
                                    $query = $DB->prepare("INSERT INTO `rankshistory`(`datetimeChange`, `idServer`, `nickLeader`, `nickPlayer`, `idFraction`, `type`, `uvalreason`) VALUES (?,?,?,?,?,?,?)");
                                    $query->execute([$date, $IDServer, $leader, $player, $idfrac, $type, $reason]);
                                    $logsCount++;
                                }
                            } elseif (mb_strpos($strlog, "продается ранг")) {
                                preg_match('/Игрок (\w+) продается ранг (\d+) игроку (\w+) за (\d+)\$ \(Фракция: (.*)\)/', $strlog, $matches);
                                if (!empty($matches)) {
                                    $leader = $matches[1];
                                    $rank = $matches[2];
                                    $player = $matches[3];
                                    $countSell = $matches[4];
                                    $organization = $matches[5];
                                    $type = "SELLRANK";
                                    foreach($allfracs as $f) {
                                        if ($f["logpars"] == $organization) {
                                            $idfrac = $f["idfrac"];
                                            break;
                                        }
                                    }
                                    $query = $DB->prepare("INSERT INTO `rankshistory`(`datetimeChange`, `idServer`, `nickLeader`, `nickPlayer`, `idFraction`, `rankChange`, `type`, `sellCount`) VALUES (?,?,?,?,?,?,?,?)");
                                    $query->execute([$date, $IDServer, $leader, $player, $idfrac, $rank, $type, $countSell]);
                                    $rankInviteIgnor = true;
                                    $logsCount++;
                                }
                            }
                        }
                    }

                    $dom = null;
                    logMessage("Обработка сервера $IDServer завершена");

                    sleep(5);
                } else {
                    $httpCode = curl_getinfo($curl, CURLINFO_HTTP_CODE);
                    logMessage("Ошибка запроса к серверу $IDServer, код ответа: $httpCode", "ERROR");
                }
            }
        }
    }

    logMessage("Скрипт rank_cron.php завершен успешно. Собрано логов: $logsCount", "SUCCESS");
?>
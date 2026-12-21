<?
    chdir(dirname(__FILE__));
	ini_set('max_execution_time', '10000');
	set_time_limit(0);
    ini_set('memory_limit', '2048M');
	ignore_user_abort(true);
    mb_internal_encoding("UTF-8");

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

        $logFile = 'logs/orgbank_cron.log';
        $timestamp = date('Y-m-d H:i:s');
        $logEntry = "[$timestamp] [$level] $message" . PHP_EOL;
        file_put_contents($logFile, $logEntry, FILE_APPEND | LOCK_EX);
    }

    $nowdate = date("Y-m-d H:i:s");
    $dateold = date('Y-m-d H:i:s', strtotime('-24 hours'));
    $logsCount = 0;
    
    logMessage("Скрипт orgbank_cron.php запущен", "SUCCESS");

    require_once 'helpers/glauth.php'; 
    require_once "helpers/aes.php";

    $header = [ 'user-agent: Arizona Leaders/1.0 (arztools.tech)' ];
    $cookieFilePath = realpath('cookies/cookie-arizona.txt');

    if(auth()) {
        logMessage("Авторизация успешна");
        $query = $DB->prepare("SELECT * FROM `fractions` ORDER BY `projectType` ASC, `idfrac` ASC");
        $query->execute();
        $allfracs = $query->fetchAll();
        logMessage("Загружено фракций: " . count($allfracs));

        $allservers = getAllServers();
        logMessage("Загружено серверов: " . count($allservers));

        foreach($allservers as $server) {
            if ($server["logs"] and $server["projectType"] == 1) { 

                $numServer = $server["idServer"];
                logMessage("Обработка сервера ID: $numServer");
                $query = $DB->prepare("SELECT * FROM `financelogs` WHERE `idServer` = '$numServer' ORDER BY `datelog` DESC LIMIT 1");
                $query->execute();
                $ranklog = $query->fetchAll();

                $lastDateUpdate =  $dateold;  

                if (!empty($ranklog)) {
                    if ((strtotime($ranklog[0]["datelog"]) - strtotime($nowdate)) / 3600 <= 24) {
                        $lastDateUpdate = $ranklog[0]["datelog"];
                        logMessage("Последнее обновление для сервера $numServer: $lastDateUpdate");
                    }
                } else {
                    logMessage("Нет предыдущих записей для сервера $numServer, используем дату: $lastDateUpdate");
                }

                $url = "https://arizonarp.logsparser.info/?server_number=$numServer&type%5B%5D=fraction_give_money&type%5B%5D=org_bank_take&sort=asc&min_period=".urlencode(date("Y-m-d H:i:s", strtotime($lastDateUpdate) + 1))."&max_period=".urlencode($nowdate)."&limit=1000";
                logMessage("URL запроса: $url");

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
                        logMessage("Успешный запрос к серверу $numServer, получен ответ 200");
                        if (!mb_strpos($resranks, A_LOGS_USER)) {
                            logMessage("Ошибка: пользователь не найден в ответе, попытка повторной авторизации", "WARNING");
                            if (!auth()) {
                                logMessage("Ошибка повторной авторизации", "ERROR");
                                exit("Ошибка повторной авторизации");
                            } else {
                                logMessage("Повторная авторизация успешна, пропускаем сервер $numServer");
                                continue;
                            }
                        }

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
                                if (mb_strpos($strlog, "пополнил счет организации")) {
                                    preg_match('/(\w+) пополнил счет организации (.*?)\(\d+\) на сумму (\d+)\$ \(Всего на счете: (\d+)\)/', $strlog, $matches);
                                    if (!empty($matches)) {
                                        $nick = $matches[1];
                                        $org = $matches[2];
                                        $count = $matches[3];
                                        $countAll = $matches[4];
                                        $idfrac = 0;
                                        foreach($allfracs as $f) {
                                            if ($f["logpars"] == $org) {
                                                $idfrac = $f["idfrac"];
                                                break;
                                            }
                                        }
                                        $query = $DB->prepare("INSERT INTO `financelogs`(`idServer`, `idfrac`, `datelog`, `nick`, `operation`, `count`, `countall`) VALUES ('$numServer','$idfrac','$date','$nick','ADD','$count','$countAll')");
                                        $query->execute();
                                        $logsCount++;
                                    }
                                } elseif (mb_strpos($strlog, "снял со счета организации")) {
                                    preg_match('/Игрок (\w+) снял со счета организации\s+(.*?)\s+(\d{1,3}(?:,\d{3})*)\s+\$.*Остаток:\s+(\d+)/', $strlog, $matches);
                                    if (!empty($matches)) {
                                        $nick = $matches[1];
                                        $org = $matches[2];
                                        $count =str_replace(",", "", $matches[3]);
                                        $countAll = $matches[4];
                                        $idfrac = 0;
                                        foreach($allfracs as $f) {
                                            if ($f["logpars"] == $org) {
                                                $idfrac = $f["idfrac"];
                                                break;
                                            }
                                        }
                                        $query = $DB->prepare("INSERT INTO `financelogs`(`idServer`, `idfrac`, `datelog`, `nick`, `operation`, `count`, `countall`) VALUES ('$numServer','$idfrac','$date','$nick','REMOVE','$count','$countAll')");
                                        $query->execute();
                                        $logsCount++;
                                    }
                                }
                            }
                        }
    
                        $dom = null;
                        logMessage("Обработка сервера $numServer завершена");

                        sleep(5);
                    } else {
                        $httpCode = curl_getinfo($curl, CURLINFO_HTTP_CODE);
                        logMessage("Ошибка запроса к серверу $numServer, код ответа: $httpCode", "ERROR");
                    }
                }
            }
        }
    } else {
        logMessage("Ошибка авторизации", "ERROR");
    }

    logMessage("Скрипт orgbank_cron.php завершен успешно. Собрано логов: $logsCount", "SUCCESS");
?>
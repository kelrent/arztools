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

    $log_important_only = true;

    function logMessage($message, $level = 'INFO') {
        global $log_important_only;
        if ($log_important_only and $level === 'INFO') {
            return;
        }

        $logFile = 'logs/grp_cron.log';
        $timestamp = date('Y-m-d H:i:s');
        $logEntry = "[$timestamp] [$level] $message" . PHP_EOL;
        file_put_contents($logFile, $logEntry, FILE_APPEND | LOCK_EX);
    }

    $nowdate = date("Y-m-d H:i:s");
    $dateold = date('Y-m-d H:i:s', strtotime('-24 hours'));
    $serversCount = 0;
    
    logMessage("Скрипт grp_cron.php запущен", "SUCCESS");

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
                $serversCount++;

                $numServer = $server["idServer"];
                $dateNow = date("Y-m-d");
                logMessage("Обработка сервера ID: $numServer, дата: $dateNow");
                $url = "https://arizonarp.logsparser.info/?server_number=$numServer&type%5B%5D=cmd_grppoint&sort=desc&min_period=$dateNow+00%3A00%3A00&max_period=$dateNow+23%3A59%3A59&limit=500";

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

                        $itog = [];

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
                                $frac = "undefined";
                                preg_match('/Администратор (\w+) выдал \+1 RP Points игроку (\w+) из организации (.+?) по причине (.+?)\. Сейчас у игрока: (\d+) RP Points/', $strlog, $matches);
                                if (!empty($matches)) {
                                    $admin = $matches[1];
                                    $player = $matches[2];
                                    $organization = $matches[3];
                                    $reason = $matches[4];

                                    foreach($allfracs as $f) {
                                        if ($f["logpars"] == $organization) {
                                            $frac = $f["fractionname"];
                                            break;
                                        }
                                    }
                                    $itog["fractions"][$frac]["allpoints"] = (!empty($itog["fractions"][$frac]["allpoints"]) ?  $itog["fractions"][$frac]["allpoints"]+1 : 1);
                                    $itog["fractions"][$frac]["logs"][] = ["date" => $date, "log" => $strlog];
                                    $itog["admins"][$admin]["count"] = (!empty($itog["admins"][$admin]["count"]) ?  $itog["admins"][$admin]["count"]+1 : 1);
                                }
                            }
                        }
    
                        $dom = null;
                        $rank = 1;
                        $allPoints = 0;

                        if (!empty($itog["fractions"])) {
                            logMessage("Обработка фракций, найдено: " . count($itog["fractions"]));
                            uasort($itog["fractions"], function ($a, $b) {
                                return $b['allpoints'] <=> $a['allpoints'];
                            });
                        
                            foreach ($itog["fractions"] as $fraction => $data) {
                                $itog["fractions"][$fraction] = [
                                    'allpoints' => $data['allpoints'],
                                    'place' => $rank,
                                    'logs' => $data["logs"],
                                ];
                                $rank++;
                                $allPoints += $data['allpoints'];
                            }
                        
                            $itog["allPoints"] = $allPoints;
                            logMessage("Общее количество поинтов: $allPoints");
                        } else {
                            logMessage("Фракции не найдены в логах", "WARNING");
                        }

                        if (!is_dir("../grpAll/{$numServer}")) {
                            mkdir(("../grpAll/{$numServer}"));
                            logMessage("Создана директория для сервера $numServer");
                        }

                        file_put_contents("../grpAll/{$numServer}/{$dateNow}.json",json_encode($itog, JSON_UNESCAPED_UNICODE));
                        logMessage("Сохранен файл данных для сервера $numServer: {$dateNow}.json");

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

    logMessage("Скрипт grp_cron.php завершен успешно. Обработано серверов: $serversCount", "SUCCESS");
?>
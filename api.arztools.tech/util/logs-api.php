<?php
require_once ROOT_DIR . '/lib/gauth.php';
require_once ROOT_DIR . '/lib/aes.php';

class LogsAPI
{
    private const PROJECT_ARIZONA = 1;
    private const PROJECT_RODINA = 2;

    private const CURL_TIMEOUT = 30;

    private const ARIZONA_DOMAIN = 'https://arizonarp.logsparser.info/';
    private const RODINA_DOMAIN = 'https://rodina.logsparser.info/';

    private $cookieFilePath;
    private $authArizona = false;
    private $authRodina = false;
    private $curlHandle = null;

    public function __destruct()
    {
        // cURL handles are automatically cleaned up in PHP 8.0+
    }

    /**
     * Получение или создание cURL ресурса
     */
    private function getCurlHandle()
    {
        if ($this->curlHandle === null) {
            $this->curlHandle = curl_init();
            curl_setopt($this->curlHandle, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($this->curlHandle, CURLOPT_HEADER, true);
            curl_setopt($this->curlHandle, CURLOPT_FOLLOWLOCATION, true);
            curl_setopt($this->curlHandle, CURLOPT_USERAGENT, 'Arizona Tools API/1.0');
            curl_setopt($this->curlHandle, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
            curl_setopt($this->curlHandle, CURLOPT_TIMEOUT, self::CURL_TIMEOUT);
            curl_setopt($this->curlHandle, CURLOPT_SSL_VERIFYPEER, false);
            curl_setopt($this->curlHandle, CURLOPT_SSL_VERIFYHOST, false);
        }
        return $this->curlHandle;
    }

    /**
     * Определение типа проекта по ID сервера
     */
    private function getProjectTypeByServerId(int $serverId): int
    {
        if (($serverId >= 0 && $serverId <= 200) || $serverId === 1000) {
            return self::PROJECT_ARIZONA;
        } elseif ($serverId >= 500 && $serverId <= 700) {
            return self::PROJECT_RODINA;
        }
        return self::PROJECT_ARIZONA;
    }

    /**
     * Нормализация ID сервера для API логов
     */
    private function normalizeServerId(int $serverId): int
    {
        return $serverId === 1000 ? 201 : ($serverId % 500);
    }

    /**
     * Получение конфигурации проекта
     */
    private function getProjectConfig(int $projectType): array
    {
        switch ($projectType) {
            case self::PROJECT_ARIZONA:
                return [
                    'domain' => self::ARIZONA_DOMAIN,
                    'cookie_file' => ROOT_DIR . '/config/arizona.cookie.txt',
                    'username' => LOGS_USER_A,
                    'password' => LOGS_PASS_A,
                    'totp_secret' => LOGS_TOTP_A
                ];
            case self::PROJECT_RODINA:
                return [
                    'domain' => self::RODINA_DOMAIN,
                    'cookie_file' => ROOT_DIR . '/config/rodina.cookie.txt',
                    'username' => LOGS_USER_R,
                    'password' => LOGS_PASS_R,
                    'totp_secret' => LOGS_TOTP_R
                ];
            default:
                throw new InvalidArgumentException('Неверный тип проекта');
        }
    }

    /**
     * Проверка авторизации в системе логов
     */
    private function checkAuth(int $projectType): bool
    {
        if ($projectType === self::PROJECT_ARIZONA) {
            if (!$this->authArizona) {
                $this->authArizona = $this->authenticate($projectType);
            }
            return $this->authArizona;
        } elseif ($projectType === self::PROJECT_RODINA) {
            if (!$this->authRodina) {
                $this->authRodina = $this->authenticate($projectType);
            }
            return $this->authRodina;
        }

        return false;
    }

    /**
     * Универсальная авторизация для любого проекта
     */
    private function authenticate(int $projectType): bool
    {
        try {
            $config = $this->getProjectConfig($projectType);
            $this->cookieFilePath = $config['cookie_file'];

            $curl = $this->getCurlHandle();
            curl_setopt($curl, CURLOPT_COOKIEFILE, $this->cookieFilePath);
            curl_setopt($curl, CURLOPT_COOKIEJAR, $this->cookieFilePath);

            $loginUrl = $config['domain'] . 'login';
            curl_setopt($curl, CURLOPT_URL, $loginUrl);
            curl_setopt($curl, CURLOPT_POST, false);

            $loginPage = curl_exec($curl);

            if (curl_errno($curl)) {
                return false;
            }

            if (strpos($loginPage, $config['username']) !== false) {
                return true;
            }

            $token = $this->extractToken($loginPage);
            if (!$token) {
                return false;
            }

            $loginResult = $this->performLogin($curl, $loginUrl, $token, $config);
            if (!$loginResult) {
                return false;
            }

            $authToken = $this->extractToken($loginResult);
            if (!$authToken) {
                return false;
            }

            $ga = new PHPGangsta_GoogleAuthenticator();
            $totpCode = $ga->getCode($config['totp_secret']);
            $authUrl = $config['domain'] . 'authenticator';

            return $this->performTwoFactorAuth($curl, $authUrl, $authToken, $totpCode, $config['username']);
        } catch (Exception $e) {
            error_log("LogsAPI | Ошибка авторизации: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Извлечение токена из HTML
     */
    private function extractToken(string $html): ?string
    {
        if (preg_match('/<input type="hidden" name="_token" value="(.+?)">/s', $html, $matches)) {
            return $matches[1];
        }
        return null;
    }

    /**
     * Выполнение логина
     */
    private function performLogin($curl, string $url, string $token, array $config): ?string
    {
        curl_setopt($curl, CURLOPT_URL, $url);
        curl_setopt($curl, CURLOPT_POST, true);
        curl_setopt($curl, CURLOPT_POSTFIELDS, [
            '_token' => $token,
            'name' => $config['username'],
            'password' => $config['password']
        ]);

        $result = curl_exec($curl);

        if (curl_errno($curl)) {
            return null;
        }

        return $result;
    }

    /**
     * Выполнение двухфакторной аутентификации
     */
    private function performTwoFactorAuth($curl, string $url, string $token, string $code, string $username): bool
    {
        curl_setopt($curl, CURLOPT_URL, $url);
        curl_setopt($curl, CURLOPT_POST, true);
        curl_setopt($curl, CURLOPT_POSTFIELDS, [
            '_token' => $token,
            'code' => $code
        ]);

        $result = curl_exec($curl);

        if (curl_errno($curl)) {
            return false;
        }

        return strpos($result, $username) !== false;
    }

    private function htmlDate(int|DateTime $date, bool $zeroTime = false): string
    {
        $date = $date instanceof DateTime ? $date->getTimestamp() : $date;

        $date = date("Y-m-d", $date);
        $time = $zeroTime ? "00:00:00" : date("H:i:s", $date);
        return $date . "+" . $time;
    }

    private function unformatValue(mixed $s): mixed
    {
        if (is_string($s)) {
            return (int) str_replace([',', ' '], '', $s);
        }
        return $s;
    }

    /**
     * Парсинг дополнительных данных из лога
     */
    private function parseSpecs(string $htmlSpecs): array
    {
        $result = [];
        $current = [];

        $lines = preg_split('/\R/u', $htmlSpecs);

        foreach ($lines as $line) {
            $line = trim($line);
            if ($line === '') continue;

            if (preg_match(
                '/\b([IVX]+):\s*([\d, ]+)\s*\/\s*([\d, ]+)\s*\/\s*([\d, ]+)(?:\s*\/\s*(\d+))?/u',
                $line,
                $m
            )) {
                if ($current) {
                    $result[] = $current;
                    $current = [];
                }
                $current['Деньги'] = $this->unformatValue($m[2]);
                $current['Банк'] = $this->unformatValue($m[3]);
                $current['Донат'] = $this->unformatValue($m[4]);
                if (isset($m[5])) {
                    $current['Уровень администрирования'] = $this->unformatValue($m[5]);
                }
                continue;
            }

            if (str_contains($line, ':')) {
                [$key, $val] = array_map('trim', explode(':', $line, 2));
                $current[$key] = $this->unformatValue($val);
                continue;
            }

            $current[] = $line;
        }

        if ($current) $result[] = $current;

        return $result;
    }

    /**
     * Парсинг IP адресов из лога
     */
    private function parseIps(string $htmlIps): array
    {
        preg_match_all(
            '/[IVXLC]+:\s*((?:\d{1,3}\.){3}\d{1,3})\s+((?:\d{1,3}\.){3}\d{1,3})/u',
            $htmlIps,
            $matches,
            PREG_SET_ORDER
        );

        return array_map(
            fn($m) => ["last" => $m[1], "reg" => $m[2]],
            $matches
        );
    }

    /**
     * Построение правильного URL с корректной обработкой параметров
     */
    private function build_query(array $params): string
    {
        $url = http_build_query($params);

        if (isset($params['types'])) {
            $typeParams = [];
            foreach ($params['types'] as $type) {
                $typeParams[] = 'type[]=' . urlencode($type);
            }
            $url .= '&' . implode('&', $typeParams);
        }

        return str_replace('%2B', '+', $url);
    }

    /**
     * Формирование URL для запроса логов
     */
    private function buildLogsUrl(string|int $player, int $serverId, ?array $types = [], ?DateTime $dateStart = null, ?DateTime $dateEnd = null, ?string $sort = 'desc'): string
    {
        $projectType = $this->getProjectTypeByServerId($serverId);
        $serverId = $this->normalizeServerId($serverId);

        $config = $this->getProjectConfig($projectType);

        $params = [
            'server_number' => $serverId,
            'player' => $player,
            'sort' => ($sort === 'asc') ? 'asc' : 'desc',
            'types' => $types
        ];

        if (isset($dateStart)) {
            $params['min_period'] = $this->htmlDate($dateStart);
        } else {
            $params['min_period'] = $this->htmlDate(new DateTime('-1 days'), true);
        }

        if (isset($dateEnd)) {
            $params['max_period'] = $this->htmlDate($dateEnd);
        }

        $str_params = $this->build_query($params);
        return $config['domain'] . "?" . $str_params;
    }

    /**
     * Парсинг логов по готовому URL
     */
    private function fetchLogs(string $url, ?int $limit = 0): array
    {
        $limit = max($limit, 0);
        $result = [
            'success' => false,
            'error' => '',
            'logs' => []
        ];

        try {
            $curl = $this->getCurlHandle();
            curl_setopt($curl, CURLOPT_URL, $url);
            curl_setopt($curl, CURLOPT_POST, false);
            curl_setopt($curl, CURLOPT_COOKIEFILE, $this->cookieFilePath);
            curl_setopt($curl, CURLOPT_COOKIEJAR, $this->cookieFilePath);

            $response = curl_exec($curl);

            if (curl_errno($curl)) {
                $error = curl_error($curl);
                $httpCode = curl_getinfo($curl, CURLINFO_HTTP_CODE);
                $result['error'] = "Ошибка cURL запроса: $error, код: $httpCode";
                return $result;
            }

            $headerSize = curl_getinfo($curl, CURLINFO_HEADER_SIZE);
            $httpCode = curl_getinfo($curl, CURLINFO_HTTP_CODE);

            if ($httpCode !== 200) {
                $result['error'] = "HTTP ошибка: код $httpCode";
                return $result;
            }

            $body = substr($response, $headerSize);

            $dom = new DOMDocument();
            libxml_use_internal_errors(true);

            if (!$dom->loadHTML($body)) {
                $result['error'] = "Ошибка загрузки HTML для парсинга";
                return $result;
            }

            libxml_clear_errors();

            $xpath = new DOMXPath($dom);
            $rows = $xpath->query('//tbody/tr');

            foreach ($rows as $rowIndex => $row) {
                if (!($row instanceof DOMElement)) {
                    continue;
                }

                $tds = $row->getElementsByTagName('td');
                if ($tds->length <= 3) {
                    continue;
                }

                $date = trim($tds->item(0)->textContent);
                $strlog = trim(strip_tags($tds->item(1)->textContent));
                $specs = trim(strip_tags($tds->item(2)->textContent));
                $ips = trim(strip_tags($tds->item(3)->textContent));

                $logEntry = [
                    'date' => $date,
                    'strlog' => $strlog,
                    'specs' => $this->parseSpecs($specs),
                    'ips' => $this->parseIps($ips)
                ];

                array_push($result['logs'], $logEntry);
                if ($limit > 0 && count($result['logs']) >= $limit) {
                    break;
                }
            }

            $result['success'] = true;
        } catch (Exception $e) {
            $result['error'] = 'Ошибка при получении логов: ' . $e->getMessage();
        }

        return $result;
    }

    /**
     * Получение логов по указанным параметрам в удобном формате
     */
    public function getLogs(string|int $player, int $serverId, ?array $types = [], ?DateTime $dateStart = null, ?DateTime $dateEnd = null, ?string $sort = "desc", ?int $limit = 0): array
    {
        $this->checkAuth($this->getProjectTypeByServerId($serverId));
        $url = $this->buildLogsUrl($player, $serverId, $types, $dateStart, $dateEnd, $sort);
        $result = $this->fetchLogs($url, $limit);

        if (!$result['success']) {
            error_log("LogsAPI::getLogs: " . $result['error']);
        }

        return $result;
    }

    /**
     * Получение IP адресов игрока
     */
    public function getUserIPs(string|int $player, int $serverId): ?array
    {
        $this->checkAuth($this->getProjectTypeByServerId($serverId));
        $url = $this->buildLogsUrl($player, $serverId, ["login", "login_setname"]);
        $result = $this->fetchLogs($url, 1);

        if (!$result['success']) {
            error_log("LogsAPI::getUserIPs:" . $result['error']);
        }

        return @$result['logs'][0]['ips'][0];
    }
}

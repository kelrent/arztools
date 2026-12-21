<?php
require_once __DIR__  . "/../../config.php";

$doljnost = [12 => "Судья", 11 => "Министр", 10 => "Лидер", 9 => "Заместитель"];
$typerank = ["giverank", "wbook", "invite", "uval", "out", "sellrank"];
$typesfin = [1 => "Передача", "Банк", "Лавка", "Обмен", "Казна", "Авто", "Донат"];

$rus_month = [
    '01'  => 'января',
    '02'  => 'февраля',
    '03'  => 'марта',
    '04'  => 'апреля',
    '05'  => 'мая',
    '06'  => 'июня',
    '07'  => 'июля',
    '08'  => 'августа',
    '09'  => 'сентября',
    '10' => 'октября',
    '11' => 'ноября',
    '12' => 'декабря'
];

$daysSrcName = ['ВС', 'ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ'];

$permisionRoleList = [
    "ADD_LEADER" => "Добавление руководителей",
    "CHANGE_LEADER" => "Взаимодействие с руководителями",
    "REMOVE_LEADER" => "Снятие руководителей",
    "SHOW_LEADER" => "Просмотр руководителей",
    "UP_LEADER" => "Перевод руководителей",
    "CHANGE_USER" => "Изменение пользователей",
    "REMOVE_USER" => "Отключение пользователей",
    "SHOW_FRACTIONS" => "Просмотр фракций",
    "ITS_ADMIN" => "Это администратор",
    "CHANGE_SETTINGS" => "Изменение настроек"
];

$iconSphere = [
    "fa-shield-halved",
    "fa-notes-medical",
    "fa-crosshairs",
    "fa-tower-observation",
    "fa-building-columns",
    "fa-radio",
    "fa-gun",
    "fa-truck-field"
];

$loadSpinner = '<div class="text-center d-flex justify-content-center align-items-center height-50"><div class="spinner-border" style="width: 4rem; height: 4rem;" role="status"><span class="visually-hidden">Загрузка...</span></div></div>';
function authuser()
{
    global $DB;
    $row = [];
    $auth = false;
    if (!empty($_SESSION["userID"])) {
        $id = $_SESSION["userID"];

        $query = $DB->prepare("SELECT * FROM users LEFT JOIN roles ON roleid = idrole LEFT JOIN permisions ON roles.idrole = permisions.idrole LEFT JOIN servers ON servers.idServer = users.primeServer WHERE id = ?");
        $query->execute([$id]);
        $res = $query->fetchAll();
        if (count($res) == 1) {
            $row = $res[0];

            if (empty($row["vkid"])) {
                $_SESSION["userVK"] = NULL;

                header("Location: /vk.php");
                die();
            }
            if (empty($row["idds"])) {
                $_SESSION["userDIscord"] = NULL;

                header("Location: /discord.php");
                die();
            }
            $_SESSION["userVK"] = $row["vkid"];
            $_SESSION["userDIscord"] = $row["idds"];

            if ($row["remove"] == 1) {
                header("Location: /denied.php");
                die();
            } else {
                $auth = true;
                if (!empty($row["primeServer"]) and (!$row["admin"] or empty($_SESSION["server"]))) {
                    $_SESSION["server"] = $row["primeServer"];
                }
                $lastonline = date("Y-m-d H:i:s");

                $query = $DB->prepare("UPDATE users SET lastonline = ? WHERE id = ?");
                $query->execute([$lastonline, $id]);

                downloadAvatar($row["idds"]);

                $row["spheres"] = get_spheres($row["sphereid"]);
            }
        } elseif (count($res) == 0) { 
            session_destroy();
        }
    }
    return ["auth" => $auth, "user" => $row];
}

function checkRemoveOnThisID($idds, $vkid) {
    global $DB;

    $query = $DB->prepare("SELECT * FROM users WHERE `idds` = ? and `vkid` = ? and `remove` = 1");
    $query->execute([$idds, $vkid]);
    $res = $query->fetchAll();
    foreach($res as $v) {
        return $v;
    }
    return false;
}

function getFormatedServerList() {
    $servers = getAllServers();

    $format = [];
    foreach($servers as $s) {
        $format[$s["idServer"]] = ["name" => $s["serverName"], "active" => $s["active"], "logs" => $s["logs"]];
    }

    return $format;
}

function getInfoAboutServer($serverID) {
    global $DB;
    $query = $DB->prepare("SELECT * FROM `servers` WHERE idServer = ?");
    $query->execute([$serverID]);
    $res = $query->fetch();
    return $res;
}


function getInfoAboutFractions($farctions, $server) {
    global $DB;

    $leaders = [];
    $placeholders = implode(',', array_fill(0, count($farctions), '?'));

    $query = $DB->prepare("SELECT * FROM leaders WHERE `active` = 1 and `serverLeader` = ? and vidfrac in ($placeholders)");
    array_unshift($farctions, $server);
    $query->execute($farctions);
    while ($row = $query->fetch()) {
        if ($row["rank"] == 10) {
            $leaders[$row["vidfrac"]]["leader"] = $row["nickleader"];
        } else {
            $leaders[$row["vidfrac"]]["zams"] = (!empty($leaders[$row["vidfrac"]]["zams"]) ? $leaders[$row["vidfrac"]]["zams"]+1 : 1);
        }
    }
    return $leaders;
}

function getOnlineLeader($id, $nowDate = NULL, $lastDate = NULL) {
    global $DB;

    if (empty($nowDate) or empty($lastDate)) {
        $nowDate = date("Y-m-d");
        $lastDate = date("Y-m-d", strtotime("-6 days"));
    }

    $queryOnline = $DB->prepare("SELECT * FROM logspanel WHERE `idlead` = ? AND `type` = '4' AND `date` between ? AND ? ORDER BY `date` DESC");
    $queryOnline->execute([$id, $lastDate, $nowDate]);
    $onlineMass = ["date" => [], "onlineAll" => 0];
    while($rowOnline = $queryOnline->fetch()) {
        $onlineMass["onlineAll"] += $rowOnline["text"];
        $onlineMass["date"][$rowOnline["date"]] = convertSecondsToTime($rowOnline["text"]);
    }

    return $onlineMass;
}

function checkRegUser($service, $id)
{
    global $DB;
    if ($service == "vk") {
        $query = $DB->prepare("SELECT * FROM users LEFT JOIN roles ON roleid = idrole LEFT JOIN permisions ON roles.idrole = permisions.idrole WHERE vkid = ?");
        $query->execute([$id]);
        $res = $query->fetchAll();
        foreach($res as $v) {
            if (!$v["remove"]) {
                return $v;
            }
        }
    }
    if ($service == "ds") {
        $query = $DB->prepare("SELECT * FROM users LEFT JOIN roles ON roleid = idrole LEFT JOIN permisions ON roles.idrole = permisions.idrole WHERE idds = ?");
        $query->execute([$id]);
        $res = $query->fetchAll();
        foreach($res as $v) {
            if (!$v["remove"]) {
                return $v;
            }
        }
    }

    return false;
}
function userOnline($lastonline)
{
    return (strtotime(date("Y-m-d H:i:s")) - strtotime($lastonline) < 300 ? true : false);
}

function getActualLeader($userID) {
    global $DB;
    $query = $DB->prepare("SELECT * FROM `leaders` LEFT JOIN `fractions` ON `vidfrac` = `idfrac` WHERE `iduser` = ? AND `active` = '1'");
    $query->execute([$userID]);
    $res = $query->fetchAll();
    if (count($res) == 1) {
        return $res[0];
    }

    return false;
}

function userforid($id)
{
    global $DB;
    $query = $DB->prepare("SELECT * FROM users LEFT JOIN roles ON roleid = idrole LEFT JOIN permisions ON roles.idrole = permisions.idrole LEFT JOIN servers ON servers.idServer = users.primeServer WHERE id = ?");
    $query->execute([$id]);
    $res = $query->fetchAll();
    if (count($res) == 1) {
        return $res[0];
    }
    return false;
}

function addloguser($idUser, $idWhoChangeUser, $type, $server = 0, $old = NULL, $new = NULL, $reason = NULL)
{
    global $DB;
    $reason = (!empty($reason) ? substr(htmlspecialchars(trim($reason)), 0, 75) : NULL);
    $user = userforid($idWhoChangeUser);
    if (checkDostup($user, "CHANGE_USER") or $idUser == $idWhoChangeUser) {
        $user["spheres"] = get_spheres($user["sphereid"]);
        $query = $DB->prepare(
            "INSERT INTO `userslogs`(`idUser`, `idWhoChangeUser`, `whoChangeUser`, `whoChangeUserAdmin`, `permWhoChangeUser`, `idServerChanges`,`typeLog`, `oldValue`, `newValue`, `reason`) 
                VALUES (?,?,?,?,?,?,?,?,?,?)"
        );
        $query->execute([$idUser, $idWhoChangeUser, $user["nick"], $user["admin"], getScrRoleUser($user), $server, $type, $old, $new, $reason]);
    }
}
function daysOnLastChange($lastChange)
{
    $dateToCompare = new DateTime($lastChange);
    $today = new DateTime();
    $interval = $today->diff($dateToCompare);
    $days = $interval->days + 1;

    if ($days % 100 >= 11 && $days % 100 <= 14) {
        $dayWord = 'дней';
    } else {
        switch ($days % 10) {
            case 1:
                $dayWord = 'день';
                break;
            case 2:
            case 3:
            case 4:
                $dayWord = 'дня';
                break;
            default:
                $dayWord = 'дней';
        }
    }

    return "$days $dayWord";
}
function validateDate($date, $format = 'Y-m-d H:i:s')
{
    $d = DateTime::createFromFormat($format, $date);
    return $d && $d->format($format) == $date;
}

function getScrLeaders($iduser)
{
    global $DB;
    $server_names = getFormatedServerList();
    $query = $DB->prepare("SELECT * FROM leaders LEFT JOIN fractions ON vidfrac = idfrac WHERE iduser = ? ORDER BY postdate DESC");
    $query->execute([$iduser]);
    $str = "";
    while ($row = $query->fetch()) {
        $str .= "<span data-bs-toggle='tooltips' data-bs-title='Сервер: {$server_names[$row["serverLeader"]]["name"]}'>{$row["fractionname"]} {$row["rank"]}</span>, ";
    }
    $str = rtrim($str, ", ");
    if (empty($str)) {
        $str = "Тут пусто";
    }
    return $str;
}

function addlogleader($idLeader, $idWhoChangeLeader, $type, $server = 0, $value = NULL, $old = NULL, $new = NULL, $reason = NULL, $showLogLeader = 1)
{
    global $DB;
    $reason = (!empty($reason) ? substr(htmlspecialchars(trim($reason)), 0, 75) : NULL);
    $user = userforid($idWhoChangeLeader);
    if (checkDostup($user, "CHANGE_LEADER") or checkDostup($user, "ADD_LEADER") or checkDostup($user, "REMOVE_LEADER")) {
        $user["spheres"] = get_spheres($user["sphereid"]);
        $query = $DB->prepare(
            "INSERT INTO `leaderlogs`(`idLeader`, `idWhoChangeLeader`, `whoChangeLeader`, `whoChangeLeaderAdmin`, `permWhoChangeLeader`, `idServerChanges`, `typeLog`, `valueChange`, `oldValue`, `newValue`, `reason`, `showLogLeader`) 
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?)"
        );
        $query->execute([$idLeader, $idWhoChangeLeader, $user["nick"], $user["admin"], getScrRoleUser($user), $server, $type, $value, $old, $new, $reason, $showLogLeader]);
    }
}

function checkDostup($user, $permision)
{
    if ($user["admin"] == 1) {
        return true;
    } else {
        if (array_key_exists($permision, $user)) {
            if ($user[$permision] == 1) {
                return true;
            }
        }
        return false;
    }
}

function getScrRoleUser($user)
{
    $roleStr = $user["srcrole"] . " ";
    foreach ($user["spheres"] as $v) {
        $roleStr .= $v["bff"] . ", ";
    }
    $roleStr = rtrim($roleStr, ", ");
    return $roleStr;
}
function checkDostupSphere($spheres, $sphereid, $admin = 0)
{
    if ($admin == 1) {
        return true;
    } else {
        global $DB;
        foreach ($spheres as $v) {
            if ($v["showLeadersFractionsSphere"] == 1) {
                $values = rtrim($v["spheresControle"], ';');
                $valuesArray = explode(';', $values);
                foreach ($valuesArray as $j) {
                    if ($sphereid == $j) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
}

function checkDostupFraction($spheres, $fraction, $admin = 0)
{
    if ($admin == 1) {
        return true;
    } else {
        global $DB;
        foreach ($spheres as $v) {
            if ($v["showLeadersFractionsSphere"] == 1) {
                $values = rtrim($v["fractionsInSphere"], ';');
                $valuesArray = explode(';', $values);
                foreach ($valuesArray as $j) {
                    if ($fraction == $j) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
}

function getUniqueArrays($array1, $array2)
{
    $combined = array_merge($array1, $array2);
    $serialized = array_map('serialize', $combined);
    $uniqueSerialized = array_unique($serialized);
    $uniqueArrays = array_map('unserialize', $uniqueSerialized);

    return $uniqueArrays;
}
function loadLeadersWeakActive($idlead, $firstdate, $lastdate) {
    global $DB;
    $table = [];

    $queryLogs = $DB->prepare("SELECT * FROM `logspanel` WHERE `idlead` = ? and `date` between ? and ?");
    $queryLogs->execute([$idlead, $firstdate, $lastdate]);

    $queryInactive = $DB->prepare("SELECT * FROM `inactives` WHERE `status` = '1' and `idlead` = ? ORDER BY `lastinactive` DESC LIMIT 1");
    $queryInactive->execute([$idlead]);
    $inactive = $queryInactive->fetch();

    $queryFreeDays = $DB->prepare("SELECT `valueChange` FROM `leaderlogs` WHERE `typeLog` = 'ADD_FREE_DAY' AND `idLeader` = ? ORDER BY `valueChange` DESC LIMIT 7");
    $queryFreeDays->execute([$idlead]);
    $freeDays = $queryFreeDays->fetchAll();

    while ($log = $queryLogs->fetch()) {
        $date = explode(" ", $log["date"])[0];

        if (empty($table[$date])) {
            $table[$date] = ["online" => 0, "invite" => 0, "uninvite" => 0, "giverank" => 0, "login" => 0, "inactive" => false, "freeDay" => false];
        }
        if ($log["type"] == 4) {
            $table[$date]["online"] = $table[$date]["online"] + $log["text"];
        }
        if (strpos($log["text"], "принял игрока") and $log["type"] == 2) {
            $table[$date]["invite"] = $table[$date]["invite"] + 1;
        }
        if (strpos($log["text"], "уволил игрока") and $log["type"] == 2) {
            $table[$date]["uninvite"] = $table[$date]["uninvite"] + 1;
        }
        if (strpos($log["text"], "изменил ранг") and $log["type"] == 2) {
            $table[$date]["giverank"] = $table[$date]["giverank"] + 1;
        }
        if (strpos($log["text"], "авторизовался на сервер") and $log["type"] == 5) {
            $table[$date]["login"] = $table[$date]["login"] + 1;
        }
        $table[$date]["inactive"] = ((!empty($inactive) and $date >= $inactive["firstinactive"] and $date <= $inactive["lastinactive"]) ? true : false);
        $freeDay = false;
        if (!empty($freeDays)) foreach($freeDays as $v) if ($date == $v["valueChange"]) { $freeDay = true; break; };
        $table[$date]["freeDay"] = $freeDay;
    }

    return $table;
}
function statsCount($server, $fractionID, $leaderNick, $firstdate, $lastdate)
{
    global $DB;
    $result = [
        "invites" => 0,
        "invitesProc" => 0,
        "invitesAll" => 0,
        "ranks" => 0,
        "ranksProc" => 0,
        "ranksAll" => 0,
        "uvals" => 0,
        "uvalsProc" => 0,
        "uvalsAll" => 0,
        "online" => 0,
        "onlineSred" => 0,
        "onlineAll" => 0
    ];
    $queryLead = $DB->prepare("SELECT * FROM leaders WHERE serverLeader = ? and vidfrac = ? and (lastdate > ? OR active = 1)");
    $queryLead->execute([$server, $fractionID, $firstdate]);
    $i = 0;
    while ($lead = $queryLead->fetch()) {
        $i++;
        $nicklead = $lead["nickleader"];
        $idlead = $lead["idlead"];

        $queryLogs = $DB->prepare("SELECT * FROM `logspanel` WHERE `idlead` = ? and (`type` = '4' or `type` = '2') and `date` between ? and ?");
        $queryLogs->execute([$idlead, $firstdate, $lastdate]);

        while ($log = $queryLogs->fetch()) {
            if (strpos($log["text"], "изменил ранг игрока")) {
                if ($nicklead == $leaderNick) {
                    $result["ranks"] += 1;
                }
                $result["ranksAll"] += 1;
            } elseif (strpos($log["text"], "уволил игрока")) {
                if ($nicklead == $leaderNick) {
                    $result["uvals"] += 1;
                }
                $result["uvalsAll"] += 1;
            } elseif (strpos($log["text"], "принял игрока")) {
                if ($nicklead == $leaderNick) {
                    $result["invites"] += 1;
                }
                $result["invitesAll"] += 1;
            } elseif ($log["type"] == 4) {
                if ($nicklead == $leaderNick) {
                    $result["online"] += $log["text"];
                }
                $result["onlineAll"] += $log["text"];
            }
        }
    }
    $result["onlineProc"] = round($result["online"] * 100 / ($result["onlineAll"] == 0 ? 1 : $result["onlineAll"]));
    $result["onlineSred"] = convertSecondsToTime(ceil($result["onlineAll"] / $i));
    $result["online"] = convertSecondsToTime($result["online"]);
    $result["invitesProc"] = round($result["invites"] * 100 / ($result["invitesAll"] == 0 ? 1 : $result["invitesAll"]));
    $result["uvalsProc"] = round($result["uvals"] * 100 / ($result["uvalsAll"] == 0 ? 1 : $result["uvalsAll"]));
    $result["ranksProc"] = round($result["ranks"] * 100 / ($result["ranksAll"] == 0 ? 1 : $result["ranksAll"]));

    return $result;
}
function fractionCount($fractionID, $server, $firstdate, $lastdate)
{
    global $DB;
    $result = [
        "invitesAll" => 0,
        "ranksAll" => 0,
        "uvalsAll" => 0,
    ];
    $queryLead = $DB->prepare("SELECT * FROM leaders WHERE serverLeader = ? and vidfrac = ? and (lastdate > ? OR active = 1)");
    $queryLead->execute([$server, $fractionID, $firstdate]);
    $i = 0;
    while ($lead = $queryLead->fetch()) {
        $i++;
        $idlead = $lead["idlead"];

        $queryLogs = $DB->prepare("SELECT * FROM `logspanel` WHERE `idlead` = ? and (`type` = '4' or `type` = '2') and `date` between ? and ?");
        $queryLogs->execute([$idlead, $firstdate, $lastdate]);

        while ($log = $queryLogs->fetch()) {
            if (strpos($log["text"], "изменил ранг игрока")) {
                $result["ranksAll"] += 1;
            } elseif (strpos($log["text"], "уволил игрока")) {
                $result["uvalsAll"] += 1;
            } elseif (strpos($log["text"], "принял игрока")) {
                $result["invitesAll"] += 1;
            }
        }
    }

    return $result;
}
function adduser($nick, $idds, $vkid, $type)
{
    global $DB;
    $nick = trim($nick);
    if (preg_match("#[A-Z][a-zA-z]+_[A-Z][a-zA-Z]+#", $nick)) {
        if (checkFreeDS($idds) and checkFreeVK($vkid)) {
            $query = $DB->prepare("INSERT INTO users (idds, vkid, nick, typereg) VALUES (?,?,?,?)");
            $query->execute([$idds, $vkid, substr(htmlspecialchars(trim($nick)), 0, 50), $type]);
            if ($idds != NULL) {
                downloadAvatar($idds);
            }
            return ["error" => 0, "id" => $DB->lastInsertId()];
        } else {
            return ["error" => 1, "msg" => "ВКонтакте или Discord неуникален. Обратитесь в тех поодержку."];
        }
    } else {
        return ["error" => 1, "msg" => "Неверный формат ника!"];
    }
}

function checkFreeDS($idds)
{
    global $DB;
    $query = $DB->prepare("SELECT * FROM users WHERE `remove` = 0 and idds = ?");
    $query->execute([$idds]);
    $res = $query->fetchAll();
    if (count($res) == 0) {
        return true;
    }
    return false;
}

function checkFreeVK($vkid)
{
    global $DB;
    $query = $DB->prepare("SELECT * FROM users WHERE `remove` = 0 and vkid = ?");
    $query->execute([$vkid]);
    $res = $query->fetchAll();
    if (count($res) == 0) {
        return true;
    }
    return false;
}

function checkSecure($user)
{
    $agent = true;
    $ip = true;
    if (empty($_SESSION['HTTP_USER_AGENT']) or $_SESSION['HTTP_USER_AGENT'] != sha1($_SERVER['HTTP_USER_AGENT'])) {
        $agent = false;
    }
    if (strlen($user["lastip"]) <= 15 and strlen($_SERVER["REMOTE_ADDR"]) <= 15) {
        $octets1 = explode('.', $user["lastip"]);
        $octets2 = explode('.', $_SERVER["REMOTE_ADDR"]);

        if (count($octets1) !== 4 || count($octets2) !== 4) {
            $ip = false;
        }

        $ip = (($octets1[0] === $octets2[0]) && ($octets1[1] === $octets2[1]));
    } else {
        $ip = ($user["lastip"] == $_SERVER["REMOTE_ADDR"]);
    }

    return ($agent && $ip);
}


function downloadbanner($idds, $isuser = false)
{
    if (!$isuser) {
        $ch = curl_init("https://discord.com/api/v10/users/" . $idds);
        curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, TRUE);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Authorization: Bot ' . DISCORD_TOKEN
        ]);

        $response = json_decode(curl_exec($ch), true);
        $avatar_url = !empty($response["banner"]) ? "https://cdn.discordapp.com/banners/{$idds}/{$response["banner"]}?size=600" : false;
        $iddiscord = $idds;
    } else {
        $iddiscord = $idds;
        $banner = $_SESSION["dsBanner"];
        $avatar_url = !empty($idds["banner"]) ? "https://cdn.discordapp.com/banners/{$iddiscord}/{$banner}?size=600" : false;
    }

    if ($avatar_url != false) {
        $ch = curl_init($avatar_url);
        curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, TRUE);
        curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);

        $response = curl_exec($ch);
        file_put_contents("{$_SERVER['DOCUMENT_ROOT']}/img/banners/{$iddiscord}.png", $response);
    } else {
        if (file_exists("{$_SERVER['DOCUMENT_ROOT']}/img/banners/$iddiscord.png")) {
            unlink("{$_SERVER['DOCUMENT_ROOT']}/img/banners/$iddiscord.png");
        }
    }
}
function getAllMeFractions($user)
{
    global $DB;
    if ($user["admin"]) {
        $query = $DB->prepare("SELECT * FROM `fractions`");
        $query->execute();
        $res = $query->fetchAll();
        return $res;
    } else {
        if (!empty($user["sphereid"])) {
            $spheresQuery = implode(',', array_filter(explode(';', $user["sphereid"])));
            $query = $DB->prepare("SELECT * FROM spheres WHERE idsphere IN ($spheresQuery) and showLeadersFractionsSphere = 1");
            $query->execute();
            $uniqueIds = [];

            while ($row = $query->fetch()) {
                $idArray = array_filter(explode(';', $row["fractionsInSphere"]));
                $uniqueIds = array_unique(array_merge($uniqueIds, $idArray));
            }
            $uniqueIds = array_values($uniqueIds); 
            $placeholders = implode(',', array_fill(0, count($uniqueIds), '?'));

            $query = $DB->prepare("SELECT * FROM `fractions` WHERE  `idfrac` in ($placeholders) ORDER BY idfrac ASC");
            $query->execute($uniqueIds);
            $res = $query->fetchAll();
            return $res;
        } else {
            return [];
        }
    }
}
function getAllRoles($server)
{
    global $DB;

    $query = $DB->prepare("SELECT * FROM `roles` WHERE `idServer` = ? OR `idServer` IS NULL ORDER BY `stage`");
    $query->execute([$server]);
    $res = $query->fetchAll();
    return $res;
}
function getAllSpheres($server)
{
    global $DB;

    $query = $DB->prepare("SELECT * FROM `spheres` WHERE showInListSpheres = 1 and idServer = ?");
    $query->execute([$server]);
    $res = $query->fetchAll();

    return $res;
}
function getAllFractions($projectType = 0)
{
    global $DB;

    if (empty($projectType)) {
        $query = $DB->prepare("SELECT * FROM `fractions` ORDER BY `projectType` ASC, `idfrac` ASC");
        $query->execute();
        $res = $query->fetchAll();

        $fractions = [
            'Аризона' => [],
            'Родина' => [],
        ];

        foreach ($res as $fraction) {
            if ($fraction['projectType'] === 1) {
                $fractions['Аризона'][] = $fraction;
            } elseif ($fraction['projectType'] === 2) {
                $fractions['Родина'][] = $fraction;
            }
        }

        return $fractions;

    } elseif ($projectType === 1) {
        $query = $DB->prepare("SELECT * FROM `fractions` WHERE `projectType` = ? AND `idfrac` <= 100 ORDER BY `idfrac` ASC");
        $query->execute([$projectType]);
        return $query->fetchAll();

    } elseif ($projectType === 2) {
        $query = $DB->prepare("SELECT * FROM `fractions` WHERE `projectType` = ? ORDER BY `idfrac` ASC");
        $query->execute([$projectType]);
        return $query->fetchAll();
    }

    return [];
}

function getSphereOnFraction($idfrac, $idServer) {
    global $DB;

    $query = $DB->prepare("SELECT * FROM `spheres` WHERE `idServer` = ? and `setSphereForLeader` = 1");
    $query->execute([$idServer]);
    $spheres = $query->fetchAll();

    foreach($spheres as $v) {
        $fractions = explode(";", $v["fractionsInSphere"]);

        foreach($fractions as $frac) {
            if ($frac == $idfrac) {
                return $v;
            }
        }
    }
    return false;
}

function getAllServers()
{
    global $DB;
    $query = $DB->prepare("SELECT * FROM `servers`");
    $query->execute();
    $res = $query->fetchAll();
    return $res;
}

function get_spheres($sphere)
{
    if (empty($sphere)) {
        return [];
    } else {
        global $DB;

        $values = rtrim(strpos($sphere, ";") ? "$sphere" : "$sphere;", ';');
        $valuesArray = explode(';', $values);
        $conditions = array_map(function ($value) {
            return "idsphere = $value";
        }, $valuesArray);
        $sphereQuery = implode(' OR ', $conditions);
        $query = $DB->prepare("SELECT * FROM spheres WHERE $sphereQuery");
        $query->execute();
        $res = $query->fetchAll();
        return $res;
    }
}

function downloadAvatar($discord_id)
{
    if (empty($discord_id)) {
        return false;
    }
    
    $avatar_dir = "/var/www/admin/data/storage.arztools.tech/leaders/avatars";
    $cache_duration = 3600; 
    
    $extensions = ['png', 'jpg', 'jpeg', 'webp', 'gif'];
    $existing_avatar = null;
    
    foreach ($extensions as $ext) {
        $avatar_file = "{$avatar_dir}/{$discord_id}.{$ext}";
        if (file_exists($avatar_file)) {
            $existing_avatar = $avatar_file;
            break;
        }
    }
    
    if ($existing_avatar && (time() - filemtime($existing_avatar)) < $cache_duration) {
        return true;
    }
    
    $ch = curl_init("https://discord.com/api/v10/users/" . $discord_id);
    curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, TRUE);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Authorization: Bot ' . DISCORD_TOKEN
    ]);
    
    $response = curl_exec($ch);
    $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    if ($http_code !== 200) {
        foreach ($extensions as $ext) {
            $old_file = "{$avatar_dir}/{$discord_id}.{$ext}";
            if (file_exists($old_file) && is_writable($old_file)) {
                unlink($old_file);
            }
        }
        return false;
    }
    
    $user_data = json_decode($response, true);
    
    if (empty($user_data['avatar'])) {
        foreach ($extensions as $ext) {
            $old_file = "{$avatar_dir}/{$discord_id}.{$ext}";
            if (file_exists($old_file) && is_writable($old_file)) {
                unlink($old_file);
            }
        }
        return false;
    }
    
    $avatar_hash = $user_data['avatar'];
    $is_animated = strpos($avatar_hash, 'a_') === 0;
    $extension = $is_animated ? 'gif' : 'webp';
    
    $avatar_url = "https://cdn.discordapp.com/avatars/{$discord_id}/{$avatar_hash}";
    if ($is_animated) {
        $avatar_url .= ".gif";
    } else {
        $avatar_url .= ".webp";
    }
    
    $ch = curl_init($avatar_url);
    curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, TRUE);
    curl_setopt($ch, CURLOPT_FOLLOWLOCATION, TRUE);
    
    $avatar_data = curl_exec($ch);
    $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    if ($http_code !== 200 || empty($avatar_data)) {
        return false;
    }
    
    foreach ($extensions as $ext) {
        $old_file = "{$avatar_dir}/{$discord_id}.{$ext}";
        if (file_exists($old_file) && is_writable($old_file)) {
            unlink($old_file);
        }
    }
    
    if (!is_dir($avatar_dir)) {
        // Подавляем предупреждение при создании директории
        if (!@mkdir($avatar_dir, 0755, true)) {
            // Проверяем, была ли директория создана другим процессом
            if (!is_dir($avatar_dir)) {
                return false;
            }
        }
    }
    
    if (!is_writable($avatar_dir)) {
        return false;
    }
    
    $file_path = "{$avatar_dir}/{$discord_id}.{$extension}";
    $result = file_put_contents($file_path, $avatar_data);
    
    if ($result !== false) {
        chmod($file_path, 0664);
    }
    
    return $result !== false;
}

function getAvatar($id)
{
    if (empty($id)) {
        return "/img/standart-ava.png";
    }
    
    $avatar_dir = "/var/www/admin/data/storage.arztools.tech/leaders/avatars";
    
    $extensions = ['png', 'jpg', 'jpeg', 'webp', 'gif'];
    foreach ($extensions as $ext) {
        $file_path = "{$avatar_dir}/{$id}.{$ext}";
        if (file_exists($file_path)) {
            return "https://storage.arztools.tech/leaders/avatars/{$id}.{$ext}";
        }
    }
    
    return "/img/standart-ava.png";
}
function getBanner($id)
{
    return file_exists("{$_SERVER['DOCUMENT_ROOT']}/img/banners/$id.png") ? "/img/banners/$id.png" : "";
}

function convertSecondsToTime($seconds)
{
    $hours = floor($seconds / 3600);
    $minutes = floor(($seconds % 3600) / 60);
    $seconds = $seconds % 60;

    return sprintf("%02d:%02d:%02d", $hours, $minutes, $seconds);
}
function timeToSeconds($time)
{
    list($hours, $minutes, $seconds) = explode(':', $time);
    return $hours * 3600 + $minutes * 60 + $seconds;
}

function numberFormat($number)
{
    return number_format($number, 0, '', '.');
}

function getDayForm($number)
{
    $number = abs($number) % 100;
    $last_digit = $number % 10;

    if ($number > 10 && $number < 20) {
        return 'дней';
    }

    if ($last_digit > 1 && $last_digit < 5) {
        return 'дня';
    } else if ($last_digit == 1) {
        return 'день';
    }

    return 'дней';
}

function getWinForm($number) {
    $number = abs($number) % 100;
    $last_digit = $number % 10;

    if ($number > 10 && $number < 20) {
        return 'побед';
    }

    if ($last_digit > 1 && $last_digit < 5) {
        return 'победы';
    } else if ($last_digit == 1) {
        return 'победа';
    }

    return 'побед';
}

function getPointForm($number) {
    $number = abs($number) % 100;
    $last_digit = $number % 10;

    if ($number > 10 && $number < 20) {
        return 'поинтов';
    }

    if ($last_digit > 1 && $last_digit < 5) {
        return 'поинта';
    } else if ($last_digit == 1) {
        return 'поинт';
    }

    return 'поинтов';
}

function daysDifference($date1, $date2)
{
    $datetime1 = new DateTime($date1);
    $datetime2 = new DateTime($date2);

    $interval = $datetime1->diff($datetime2);

    return $interval->days;
}

function toNumbers($hexString)
{
    $numbers = [];
    for ($i = 0; $i < strlen($hexString); $i += 2) {
        $numbers[] = hexdec(substr($hexString, $i, 2));
    }
    return $numbers;
}

function toHex($numbers)
{
    $hexString = "";
    foreach ($numbers as $number) {
        $hexString .= str_pad(dechex($number), 2, '0', STR_PAD_LEFT);
    }
    return $hexString;
}
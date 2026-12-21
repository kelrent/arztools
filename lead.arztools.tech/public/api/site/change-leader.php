<? 
    session_start();
    require_once("../../assets/functions.php");
    require_once("../../../connection.php");
    $auth = authuser();
    if (!$auth["auth"]) {
        exit;
    }
    $user = $auth["user"];

    $msg = [];
    header('Content-type: application/json');

    if (empty($_POST["id"])) {
        exit(json_encode([["success" => false, "msg" => "Ошибка запроса!"]]));
    }

    $leaderid = $_POST["id"];

    $query = $DB->prepare("SELECT * FROM `leaders` LEFT JOIN users ON iduser = id LEFT JOIN fractions ON vidfrac = idfrac WHERE `idlead` = ?");
    $query->execute([$leaderid]);
    $res = $query->fetchAll();

    if (count($res) !== 1) {
         exit(json_encode([["success" => false, "msg" => "Ошибка поиска лидера!"]]));
    }

    $leader = $res[0];
    $server = empty($_SESSION["server"]) ? 0 : $_SESSION["server"];

    if (!checkDostup($user, "CHANGE_LEADER") or !checkDostupFraction($user["spheres"], $leader["vidfrac"], $user["admin"]) or ($server != $leader["serverLeader"] and !$user["admin"])) {
        exit(json_encode([["success" => false, "msg"=>"Недостаточно прав!"]]));
    }

    try {
        $DB->beginTransaction();
        if (!empty($_POST["ball"]) and !empty(trim($_POST["ballreason"]))) {
            $balls = $_POST["ball"];
            $reason = substr(htmlspecialchars(trim($_POST["ballreason"])), 0, 75);
            $old = $leader["balls"];
            if (intval(substr($balls, 1)) != 0) {
                $new = $old + ((substr($balls, 0, 1) === '-') ? -1 : 1) * intval(substr($balls, 1));

                $query = $DB->prepare("UPDATE `leaders` SET `balls`= ? WHERE `idlead` = ?");
                $query->execute([$new, $leaderid]);
                                
                addlogleader($leaderid, $user["id"], "CHANGE_BALLS", $server,$balls, $old, $new, $reason);

                $msg[] = ["success" => true, "msg" => "Вы успешно изменили количество баллов. Было: $old, стало: $new"];
            } else {
                $msg[] = ["success" => false, "msg" => "Ошибка изменения баллов"];
            }
        } else {
            if (!empty($_POST["ball"]) and empty(trim($_POST["ballreason"]))) {
                $msg[] = ["success" => false, "msg" => "Не заполнена причина изменения баллов"];
            } elseif (empty($_POST["ball"]) and !empty(trim($_POST["ballreason"]))) {
                $msg[] = ["success" => false, "msg" => "Не заполнено действие с баллами"];
            }
        }
        if (!empty($_POST["vig"]) and !empty(trim($_POST["reasonvigs"]))) {
            $vigs = $_POST["vig"];
            $reason = substr(htmlspecialchars(trim($_POST["reasonvigs"])), 0, 75);
            $old = $leader["vigs"];
            if (intval(substr($vigs, 1)) != 0) {
                $new = $old + ((substr($vigs, 0, 1) === '-') ? -1 : 1) * intval(substr($vigs, 1));

                $query = $DB->prepare("UPDATE `leaders` SET `vigs`= ? WHERE `idlead` = ?");
                $query->execute([$new, $leaderid]);
                                
                addlogleader($leaderid, $user["id"], "CHANGE_VIGS", $server,$vigs, $old, $new, $reason);
                $leader["vigs"] = $new;
                $msg[] = ["success" => true, "msg" => "Вы успешно изменили количество выговоров. Было: $old, стало: $new"];
            } else {
                $msg[] = ["success" => false, "msg" => "Ошибка изменения выговоров"];
            }
        } else {
            if (!empty($_POST["vigs"]) and empty(trim($_POST["reasonvigs"]))) {
                $msg[] = ["success" => false, "msg" => "Не заполнена причина изменения выговоров"];
            } elseif (empty($_POST["vigs"]) and !empty(trim($_POST["reasonvigs"]))) {
                $msg[] = ["success" => false, "msg" => "Не заполнено действие с выговорами"];
            }
        }
        if (!empty($_POST["days"]) and !empty(trim($_POST["reasondays"]))) {
            $days = $_POST["days"];
            $reason = substr(htmlspecialchars(trim($_POST["reasondays"])), 0, 75);
            $old = $leader["dayssrok"];
            if (intval(substr($days, 1)) != 0) {
                $new = $old + ((substr($days, 0, 1) === '-') ? -1 : 1) * intval(substr($days, 1));

                $query = $DB->prepare("UPDATE `leaders` SET `dayssrok`= ? WHERE `idlead` = ?");
                $query->execute([$new, $leaderid]);
                                
                addlogleader($leaderid, $user["id"], "CHANGE_DAYS", $server,$days, $old, $new, $reason);

                $msg[] = ["success" => true, "msg" => "Вы успешно изменили дни срока. Было: $old, стало: $new"];
            } else {
                $msg[] = ["success" => false, "msg" => "Ошибка изменения дней срока!"];
            }
        } else {
            if (!empty($_POST["days"]) and empty(trim($_POST["reasondays"]))) {
                $msg[] = ["success" => false, "msg" => "Не заполнена причина изменения дней срока"];
            } elseif (empty($_POST["days"]) and !empty(trim($_POST["reasondays"]))) {
                $msg[] = ["success" => false, "msg" => "Не заполнено действие с днями срока"];
            }
        }
        if (!empty($_POST["defpreds"]) and !empty(trim($_POST["reasondefpreds"]))) {
            $preds = $_POST["defpreds"];
            $reason = substr(htmlspecialchars(trim($_POST["reasondefpreds"])), 0, 75);
            $old = $leader["defends"];
            if (intval(substr($preds, 1)) != 0) {
                $new = $old + ((substr($preds, 0, 1) === '-') ? -1 : 1) * intval(substr($preds, 1));

                $query = $DB->prepare("UPDATE `leaders` SET `defends`= ? WHERE `idlead` = ?");
                $query->execute([$new, $leaderid]);
                                
                addlogleader($leaderid, $user["id"], "CHANGE_DEFS", $server,$preds, $old, $new, $reason);

                $msg[] = ["success" => true, "msg" => "Вы успешно изменили защиту от предупреждений. Было: $old, стало: $new"];
            } else {
                $msg[] = ["success" => false, "msg" => "Ошибка изменения защиты от предупреждений!"];
            }
        } else {
            if (!empty($_POST["defpreds"]) and empty(trim($_POST["reasondefpreds"]))) {
                $msg[] = ["success" => false, "msg" => "Не заполнена причина изменения защиты от предупреждений"];
            } elseif (empty($_POST["defpreds"]) and !empty(trim($_POST["reasondefpreds"]))) {
                $msg[] = ["success" => false, "msg" => "Не заполнено действие с защитой от предупреждений"];
            }
        }
        if (!empty($_POST["pred"]) and !empty(trim($_POST["reasonpred"]))) {
            $serverInfo = getInfoAboutServer($leader["primeServer"]);

            $pred = $_POST["pred"];
            $reason = substr(htmlspecialchars(trim($_POST["reasonpred"])), 0, 75);
            $old = $leader["preds"];
            if (intval(substr($pred, 1)) != 0) {
                $valueChangePreds = ((substr($pred, 0, 1) === '-') ? -1 : 1) * intval(substr($pred, 1));
                $new = $old + $valueChangePreds;

                $addPreds = true;
                if ($valueChangePreds > 0) {
                    if ($leader["defends"] > 0) {
                        $oldDefs = $leader["defends"];
                        $predsTemp = $new - $old;
                        
                        if ($predsTemp <= $leader["defends"]) {
                            $defs = $leader["defends"] - $predsTemp;
                            $query = $DB->prepare("UPDATE `leaders` SET `defends` = ? WHERE `idlead` = ?");
                            $query->execute([$defs, $leaderid]);
                            $addPreds = false;
                            addlogleader($leaderid, $user["id"], "CHANGE_DEFS", $server,$pred, $oldDefs, $defs, $reason);
                            $msg[] = ["success" => true, "msg" => "Предупреждения не были выданы из-за защиты! Значение защиты уменьшено до $defs"];
                        } else {
                            $predsOst = $valueChangePreds - $oldDefs;
                            $new = $old + $predsOst;
                            $query = $DB->prepare("UPDATE `leaders` SET `defends` = ? WHERE `idlead` = ?");
                            $query->execute(["0", $leaderid]);
                            addlogleader($leaderid, $user["id"], "CHANGE_DEFS", $server,"-$oldDefs", $oldDefs, 0, $reason);
                            $msg[] = ["success" => true, "msg" => "Изменено занчение зашиты с $oldDefs до 0"];
                        }
                    }
                }

                if ($addPreds) {
                    if ($leader["rank"] == 9) {
                        $maxPreds = ($leader["isGos"] ? $serverInfo["ZAM_GOS_MAX_PREDS"] : $serverInfo["ZAM_NEL_MAX_PREDS"]);
                    } else {
                        $maxPreds = ($leader["isGos"] ? $serverInfo["LEAD_GOS_MAX_PREDS"] : $serverInfo["LEAD_NEL_MAX_PREDS"]);
                    }

                    addlogleader($leaderid, $user["id"], "CHANGE_PREDS", $server,$pred, $old, $new%$maxPreds, $reason);
                    if ($new >= $maxPreds) {
                        sleep(1);
                        $oldVigs = $leader["vigs"];
                        $vigscount = $leader["vigs"];
                        while($new >= $maxPreds) {
                            $new = $new - $maxPreds;
                            addlogleader($leaderid, $user["id"], "CHANGE_VIGS", $server,"+1", $vigscount, ++$vigscount, $maxPreds."/".$maxPreds." предупреждения");
                        }
                        $msg[] = ["success" => true, "msg" => "Вы успешно изменили количество выговоров. Было: $oldVigs, стало: $vigscount"];
                        $query = $DB->prepare("UPDATE `leaders` SET `vigs`= ?, `preds` = ? WHERE `idlead` = ?");
                        $query->execute([$vigscount, $new, $leaderid]);
                    } else {
                        $query = $DB->prepare("UPDATE `leaders` SET `preds` = ? WHERE `idlead` = ?");
                        $query->execute([$new, $leaderid]);
                    }
                    $msg[] = ["success" => true, "msg" => "Вы успешно изменили количество предупреждений. Было: $old, стало: $new"];
                }
            } else {
                $msg[] = ["success" => false, "msg" => "Ошибка изменения предупреждений"];
            }
        } else {
            if (!empty($_POST["pred"]) and empty(trim($_POST["reasonpred"]))) {
                $msg[] = ["success" => false, "msg" => "Не заполнена причина изменения предупреждений"];
            } elseif (empty($_POST["pred"]) and !empty(trim($_POST["reasonpred"]))) {
                $msg[] = ["success" => false, "msg" => "Не заполнено действие с предупреждениями"];
            }
        }

        if (isset($_POST["aboutLeader"])) {
            $text = trim(htmlspecialchars($_POST["aboutLeader"]));
            if ($text != $leader["about"]) {
                $iduser = $user["id"];

                $query = $DB->prepare("UPDATE `leaders` SET `about` = ? WHERE `idlead` = ?");
                $query->execute([$text, $leaderid]);

                addlogleader($leaderid, $user["id"], "CHANGE_ABOUT", $server);

                $msg[] = ["success" => true, "msg" => "Вы успешно изменили примечание"];
            }
        }
        $DB->commit();
    } catch (Exception $e) {
        $DB->rollBack();
        exit(json_encode(["success" => false, "msg" => "Ошибка изменения руководителя! Обратитесь к администрации сайта"]));
    }

    echo json_encode($msg);
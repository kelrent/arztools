<?php 
    session_start();
    require_once("../assets/functions.php");
    require_once("../../connection.php");

    $auth = authuser();
    if (!$auth["auth"]) {
        exit;
    }

    $user = $auth["user"];
    if (!checkDostup($user, "ITS_ADMIN")) {
        exit;
    }
    if (empty($_SESSION["server"])) { ?>
        <div class="text-center py-5">
            <h3>Не выбран сервер отображения!</h3>
            <a class="btn main-btn" data-bs-toggle="modal" data-bs-target="#changeServer"><i class="fa-solid fa-globe"></i> Выбрать сервер</a>
        </div> 
    <? exit;    
    }
    
    $server = $_SESSION["server"];
    $page = round(!empty($_GET["page"]) ? $_GET["page"] : 1);
    $nickSearch = !empty($_GET["nick"]) ? trim($_GET["nick"]) : "";
    $offset = 50 * ($page - 1);
    $type = !empty($_GET["type"]) ? "AND `type`= ?" : "";
    $frac = !empty($_GET["fraction"]) ? "AND `rankshistory`.`idFraction` = ?" : "";

    $queryRanks = $DB->prepare("SELECT * FROM `rankshistory` LEFT JOIN fractions ON rankshistory.idFraction = fractions.idfrac WHERE idServer = $server and (`nickPlayer` LIKE ? OR `nickLeader` LIKE ?) $frac $type ORDER BY `datetimeChange` DESC LIMIT 50 OFFSET ?");
    $exetMass = ['%' . $nickSearch . '%','%' . $nickSearch . '%'];

    if (!empty($_GET["option"]) and !empty($nickSearch)) {

        $option = $_GET["option"];

        if ($option == "on_lead") {
            $queryRanks = $DB->prepare("SELECT * FROM `rankshistory` LEFT JOIN fractions ON rankshistory.idFraction = fractions.idfrac WHERE idServer = $server and `nickLeader` LIKE ? $frac $type AND (`type` <> 'WBOOK' and `type` <> 'OUT') ORDER BY `datetimeChange` DESC LIMIT 50 OFFSET ?");
            $exetMass = ['%' . $nickSearch . '%'];
        } elseif ($option == "on_player") {
            $queryRanks = $DB->prepare("SELECT * FROM `rankshistory` LEFT JOIN fractions ON rankshistory.idFraction = fractions.idfrac WHERE idServer = $server and (`nickPlayer` LIKE ? OR (`nickLeader` LIKE ? AND (`type` = 'WBOOK' OR `type` = 'OUT'))) $frac $type ORDER BY `datetimeChange` DESC LIMIT 50 OFFSET ?");
        }
    } 

    if (!empty($_GET["fraction"])) {
        $exetMass[] = $_GET["fraction"];
    }
    if (!empty($_GET["type"])) {
        $exetMass[] = strtoupper($_GET["type"]);
    }

    $exetMass[] = $offset;

    $queryRanks->execute($exetMass);
    $ranks = $queryRanks->fetchAll();

    if (!empty($ranks)) {
        $countrank = count($ranks);
        foreach($ranks as $row) { ?>
            <div class="card mb-3">
                <div class="card-body">
                    <p class="mb-1 d-flex justify-content-between" style="color: var(--white-color)">
                        <span>
                        <?
                            switch($row["type"]) {
                                case("GIVERANK"):
                                    echo "Лидер {$row["nickLeader"]} изменил ранг игрока {$row["nickPlayer"]}. Ранг: {$row["rankChange"]}";
                                    break;
                                case("WBOOK"):
                                    echo "Игрок {$row["nickPlayer"]} изменил себе ранг. Ранг: {$row["rankChange"]}";
                                    break;
                                case("INVITE"):
                                    echo "Лидер {$row["nickLeader"]} принял в организацию {$row["nickPlayer"]}. Ранг: {$row["rankChange"]}";
                                    break;
                                case("OUT"):
                                    echo "Игрок {$row["nickPlayer"]} ушёл из фракции {$row["uvalreason"]}";
                                    break;
                                case("UVAL"):
                                    echo "Лидер {$row["nickLeader"]} уволил игрока {$row["nickPlayer"]} по причине: {$row["uvalreason"]}";
                                    break;
                                case("SELLRANK"):
                                    echo "Лидер {$row["nickLeader"]} продал {$row["rankChange"]} ранг игроку {$row["nickPlayer"]} за ".numberFormat($row["sellCount"])."$";
                                    break;
                                default:
                                    echo "Лог неотформатирован: {$row["type"]}";
                                    break;
                            }
                        ?>
                        </span>
                        <i class="fa-solid fa-copy copyLogs"></i>
                    </p>
                    <div class="d-flex justify-content-between">
                    <p class="mb-0 d-inline"><?= date("d.m.Y H:i:s", strtotime($row["datetimeChange"]))?></p>
                    <p class="mb-0">Фракция: <?= $row["idFraction"] == 0 ? "Undefined" : $row["fullname"]?></p>
                    </div>
                </div>
            </div>
        <? } ?>
        <nav class="info-bottom">
            <p class="fs-7">Показано с <?= 50 * ($page-1)+1 ?> по <?= 50 * $page > $countrank ? $countrank : 50 * $page?> из <?= $countrank?> записей</p>
            <?if ($countrank > 50) {?>
            <ul class="pagination justify-content-center">
                <? 
                if ($page > 3) { ?>
                    <li class="page-item"><a class="page-link fs-7" onclick='ranks("<?=$_GET["nick"]?>",1,"<?=$_GET["fraction"]?>", "<?=$_GET["type"]?>")'>1</a></li>
                    <li class="page-item"><a class="page-link fs-7">...</a></li>
                <?}
                for($i = $page - 2; $i <= $page + 2; $i++) { 
                    if ($i > 0 and $countrank-50 > -50) {
                        if ($countrank-50 * $i > -50) {?>
                            <li class="page-item"><a class="page-link fs-7<?= $page == $i ? " active" : ""?>" onclick='ranks("<?=$_GET["nick"]?>",<?=$i?>,"<?=$_GET["fraction"]?>", "<?=$_GET["type"]?>")'><?=$i?></a></li>
                        <?
                        }
                    }
                } 
                if ($page + 3 <= ceil($countrank / 50)) { ?>
                    <li class="page-item"><a class="page-link fs-7">...</a></li>
                    <li class="page-item"><a class="page-link fs-7" onclick='ranks("<?=$_GET["nick"]?>",<?=ceil($countrank / 50)?>,"<?=$_GET["fraction"]?>", "<?=$_GET["type"]?>")'><?=ceil($countrank / 50)?></a></li>
                <?}?>
            </ul>
            <? }?>
        </nav>
        <script>
            $('.copyLogs').click(function() {
                let dateTimeText = $(this).closest('.card-body').find('.mb-0.d-inline').text().trim();
                let contentText = $(this).closest('.card-body').find('span').text().trim();

                navigator.clipboard.writeText(dateTimeText + '   ' + contentText).then(function() {
                    round_success_noti(`Лог успешно скопирован в буфер обмена!`);
                }, function(err) {
                    round_error_noti(`Произошла ошибка при копировании текста: ${err}`);
                });
            });
            tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltips"]')
            tooltipList = [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl))
        </script>
    <? } else { ?>
        <h5 class="text-center pt-2">Логи повышения не найдены.</h5>
    <? }
?>
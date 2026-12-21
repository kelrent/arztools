<?php 
    session_start();
    require_once("../assets/functions.php");
    require_once("../../connection.php");

    $auth = authuser();
    if (!$auth["auth"]) {
        header("Location: /");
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
    <? 
        exit;
    }
    $server = $_SESSION["server"];

    $situationsFind = false;

    if (empty($_GET["date"])) {
        $directory = "../../grpAll/{$server}";
        if (is_dir($directory)) {
            $scanned_directory = array_diff(scandir($directory, SCANDIR_SORT_DESCENDING), array('..', '.'));

            $allGrp = ["vinners" => [], "admins" => [], "grp" => []];

            if (!empty($scanned_directory)) {
                foreach ($scanned_directory as $v) {
                    $grpdate = substr($v, 0, strpos($v, "."));
                    if ($grpdate > date("Y-m-d", strtotime("-3 months"))) {
                        $json = json_decode(file_get_contents("../../grpAll/{$server}/{$v}"), true); 
                        $situationsFind = true;
                        if (!empty($json)) {
                            foreach($json["fractions"] as $k => $f) {
                                if ($f["place"] == 1) {
                                    $allGrp["vinners"][$k] = (!empty($allGrp["vinners"][$k]) ? $allGrp["vinners"][$k]+1 : 1);
                                }
                                if ($f["place"] <= 4) {
                                    $allGrp["grp"][$grpdate]["vinners"][] = $k;
                                }
                            }
                            foreach($json["admins"] as $k => $f) {
                                $allGrp["admins"][$k] = (!empty($allGrp["admins"][$k]) ? $allGrp["admins"][$k] + $f["count"] : $f["count"]);
                            }
                            uasort($allGrp["vinners"], function ($a, $b) {
                                return $b <=> $a;
                            });
                            uasort($allGrp["admins"], function ($a, $b) {
                                return $b <=> $a;
                            });

                            $allGrp["grp"][$grpdate]["allpoints"] = $json["allPoints"];
                        } else {
                            $allGrp["grp"][$grpdate] = [];
                        }
                    }
                }?>
                <div class="new-grp-cont">
                    <div class="row new-grp-charts">
                        <div class="col-md-6 mb-3">
                            <div class="card">
                                <div class="card-header text-center">
                                    Топ 3 <span data-bs-toggle='tooltips' data-bs-title="По числу 1-ых мест на случайных ситуациях за 3 месяца">победителя</span> случайной ситуации за 3 месяца
                                </div>   
                                <div class="card-body">
                                    <? 
                                        $i = 3;
                                        if ($situationsFind) {
                                            foreach($allGrp["vinners"] as $k => $v) { ?>
                                                <div class="mb-3">
                                                    <div class="d-flex justify-content-between mb-2">
                                                        <span><?=$k?></span>
                                                        <span><?=$v?> <?=getWinForm($v)?></span>
                                                    </div>
                                                    <div class="progress">
                                                        <div class="progress-bar" style="width: <?=$i * 33.3333?>%"></div>
                                                    </div>
                                                </div>
                                            <?  $i--;
                                                if ($i == 0) break;
                                            }    
                                        } else { ?>
                                            <p class="mb-0 text-muted text-center">Ситуации не найдены</p>
                                        <? }
                                    ?>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-6 mb-3">
                            <div class="card">
                                <div class="card-header text-center">
                                    Топ 3 <span data-bs-toggle='tooltips' data-bs-title="По числу выданных поинтов на случайных ситуациях за 3 месяца">администрации</span> по выданным поинтам за 3 месяца
                                </div>   
                                <div class="card-body">
                                <? 
                                    $i = 3;
                                    if ($situationsFind) {
                                        $admins = [];
                                        foreach($allGrp["admins"] as $k => $v) {
                                            if (!empty($admins[$v]) and count($admins[$v]) == 3) {
                                                continue;
                                            }
                                            $admins[$v][] = $k;
                                        }
                                        foreach($admins as $k => $v) { ?>
                                            <div class="mb-3">
                                                <div class="d-flex justify-content-between mb-2">
                                                    <span><?= implode(", ", $v)?></span>
                                                    <span><?=$k?> <?=getPointForm($k)?></span>
                                                </div>
                                                <div class="progress">
                                                    <div class="progress-bar" style="width: <?=$i * 33.3333?>%"></div>
                                                </div>
                                            </div>
                                        <?  $i--;
                                            if ($i == 0) break;
                                        } 
                                    } else { ?>
                                        <p class="mb-0 text-muted text-center">Ситуации не найдены</p>
                                    <? } 
                                ?>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="card">
                        <div class="card-header">Последние случайные ситуации</div>
                        <div class="card-body pb-0">
                            <? if ($situationsFind) {
                                foreach($allGrp["grp"] as $k => $v) { 
                                    if (!empty($v)){?>
                                        <div class="new-grp-item p-4 mb-2">
                                            <div class="new-grp-content-wrapper">
                                                <div class="left-content">
                                                    <h4><?= date("d ".$rus_month[date("m", strtotime($k))]." Y", strtotime($k))?></h4>
                                                    <div class="new-grp-position-badges">
                                                        <?= !empty($v["vinners"][0]) ? '<span style="background-color:#ffd9007f;" class="new-grp-position-badge"><span class="new-grp-position-number">1</span>'.$v["vinners"][0].'</span>' : ""?>
                                                        <?= !empty($v["vinners"][1]) ? '<span style="background-color:#c0c0c07f;" class="new-grp-position-badge"><span class="new-grp-position-number">2</span>'.$v["vinners"][1].'</span>' : ""?>
                                                        <?= !empty($v["vinners"][2]) ? '<span style="background-color:#b873337f;" class="new-grp-position-badge"><span class="new-grp-position-number">3</span>'.$v["vinners"][2].'</span>' : ""?>
                                                    </div>
                                                </div>
                                                <div class="new-grp-right-content">
                                                    <span class="new-grp-winners-badge text-center w-100"><?=$v["allpoints"]?> RP <?=getPointForm($v["allpoints"])?></span>
                                                    <a onclick="situations('<?=$k?>')" class="btn main-btn w-100 rounded-0 rounded-bottom-3">Подробнее</a>
                                                </div>
                                            </div>
                                        </div>
                                    <? } else { ?>
                                        <div class="new-grp-item p-4 mb-2">
                                            <div class="new-grp-content-wrapper">
                                                <div class="left-content">
                                                    <h4><?= date("d ".$rus_month[date("m", strtotime($k))]." Y", strtotime($k))?></h4>
                                                    <div class="new-grp-position-badges">
                                                        Информация отсутствует
                                                    </div>
                                                </div>
                                                <div class="new-grp-right-content">
                                                    <span class="new-grp-winners-badge text-center w-100">0 RP поинтов</span>
                                                    <a class="btn main-btn w-100 rounded-0 rounded-bottom-3 disabled">Подробнее</a>
                                                </div>
                                            </div>
                                        </div>
                                    <? } 
                                }
                            } else { ?>
                                <p class="mb-0 text-muted text-center">Ситуации не найдены</p> 
                            <? } ?>
                        </div>
                    </div>
                </div>
                <script>
                    tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltips"]')
                    tooltipList = [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl))
                </script>
            <?
            } else { ?>
                <h5 class="text-center pt-2">Случайные ситуации не найдены.</h5>
            <?}
        } else { ?>
            <h5 class="text-center pt-2">Случайные ситуации не найдены.</h5>
        <?}
    } else {
        if (file_exists("../../grpAll/{$server}/".$_GET["date"].".json")) {
            $json = json_decode(file_get_contents("../../grpAll/{$server}/".$_GET["date"].".json"), true); 
            if (!empty($json)) {
                $ast = ""; $bst = ""; $cst = ""; $dst = "";
                foreach($json["fractions"] as $k => $v) {
                    switch($v["place"]) {
                        case(1):
                            $ast = $k;
                            break;
                        case(2):
                            $bst = $k;
                            break;
                        case(3):
                            $cst = $k;
                            break;
                        case(4):
                            $dst = $k;
                            break;
                        default:
                            break;
                    }
                } ?>
                <h3 class="text-center mb-5 text-muted"><?=date("d.m.Y", strtotime($_GET["date"]))?></h3>
                <div class="row mb-5">
                    <div class="mb-2">
                        <a onclick="situations()" class="button-arrow-back"><i class="fa-solid fa-arrow-left"></i>Вернуться назад</a>
                    </div>
                    <div class="col-md-4">
                        <div class="card mb-4">
                            <div class="card-header">Победители</div>
                            <div class="card-body">
                                <? if (!empty($ast)) { ?>
                                <div class="new-grp-winner-card p-3 mb-3">
                                    <div class="d-flex align-items-center">
                                        <i class="fa-solid fa-trophy new-grp-trophy-gold fs-2 me-3"></i>
                                        <div>
                                            <h5 class="mb-1"><?=$ast?></h5>
                                            <span class="new-grp-points-badge bg-primary badge"><?=$json["fractions"][$ast]["allpoints"]?> <?=getPointForm($json["fractions"][$ast]["allpoints"])?></span>
                                        </div>
                                    </div>
                                </div>
                                <? } 
                                if (!empty($bst)) {?>
                                <div class="new-grp-winner-card p-3 mb-3">
                                    <div class="d-flex align-items-center">
                                        <i class="fa-solid fa-trophy new-grp-trophy-silver fs-2 me-3"></i>
                                        <div>
                                            <h5 class="mb-1"><?=$bst?></h5>
                                            <span class="new-grp-points-badge bg-primary badge"><?=$json["fractions"][$bst]["allpoints"]?> <?=getPointForm($json["fractions"][$bst]["allpoints"])?></span>
                                        </div>
                                    </div>
                                </div>
                                <? }
                                if (!empty($cst)) { ?>
                                <div class="new-grp-winner-card p-3 mb-3">
                                    <div class="d-flex align-items-center">
                                        <i class="fa-solid fa-trophy new-grp-trophy-bronze fs-2 me-3"></i>
                                        <div>
                                            <h5 class="mb-1"><?=$cst?></h5>
                                            <span class="new-grp-points-badge bg-primary badge"><?=$json["fractions"][$cst]["allpoints"]?> <?=getPointForm($json["fractions"][$cst]["allpoints"])?></span>
                                        </div>
                                    </div>
                                </div>
                                <? } 
                                if (!empty($dst)) {?>
                                <div class="new-grp-winner-card p-3">
                                    <div class="d-flex align-items-center">
                                        <i class="fa-solid fa-award fs-2 me-3"></i>
                                        <div>
                                            <h5 class="mb-1"><?=$dst?></h5>
                                            <span class="new-grp-points-badge bg-primary badge"><?=$json["fractions"][$dst]["allpoints"]?> <?=getPointForm($json["fractions"][$dst]["allpoints"])?></span>
                                        </div>
                                    </div>
                                </div>
                                <? } ?>
                            </div>
                        </div>
                        <div class="card mb-4">
                            <div class="card-header">Распределение поинтов</div>
                            <div class="card-body">
                                <div class="new-grp-chart-container" id="pointsChartBox">
                                    <canvas id="pointsChart" style="display: block; box-sizing: border-box; height: 167px; width: 167px;" width="189" height="189" class="p-3"></canvas>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-8">
                        <div class="card new-grp-admin-card mb-4 shadow-sm">
                            <div class="card-header bg-primary text-white d-flex justify-content-between align-items-center"><span>Администрация на ситуации</span><span class="badge bg-primary text-white">Всего: <?=count($json["admins"])?></span></div>
                            <div class="card-body pb-0">
                                <div class="admin-list rounded">
                                    <div class="row">
                                    <? foreach($json["admins"] as $k => $v) {?>
                                        <div class="col-md-6 mb-1 px-2">
                                            <div class="d-flex align-items-center justify-content-between">
                                                <?= $k ?>
                                                <span class="badge bg-primary rounded-pill new-grp-badge-admin">
                                                    <i class="fa-solid fa-star me-1"></i><?=$v["count"]?> <span><?=getPointForm($v["count"])?></span>
                                                </span>
                                            </div>
                                        </div>
                                        <?}?>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="card">
                            <div class="card-header bg-primary text-white d-flex justify-content-between align-items-center"><span>Детальное распределение поинтов</span><span class="badge bg-primary text-white">Всего: <?=$json["allPoints"]?></span></div>
                            <div class="card-body p-0">
                                <div class="accordion accordion-flush" id="pointsAccordion">
                                    <? foreach($json["fractions"] as $k => $v) { 
                                        $col = str_replace(" ", "", $k); ?>
                                        <div class="accordion-item">
                                            <h2 class="accordion-header">
                                            <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#collapse<?= $col?>" aria-expanded="false" aria-controls="collapse<?= $col?>">
                                                <?=$k?> (<?=$v["allpoints"]?>)
                                            </button>
                                            </h2>
                                            <div id="collapse<?= $col?>" class="accordion-collapse collapse" data-bs-parent="#accordionExample">
                                                <div class="accordion-body p-1">
                                                    <ul class="list-group list-group-flush">
                                                    <? foreach($v["logs"] as $v) { ?>
                                                        <li class="list-group-item p-2"><div class="d-flex justify-content-between"><span><?=$v["log"]?></span><i class="fa-solid fa-copy copyLogs"></i></div><span class="date-text"><?= $v["date"] ?></span></li>
                                                    <?}?>
                                                    </ul>
                                                </div>                                        
                                            </div>
                                        </div>
                                    <?}?>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <script src="/assets/js/chart.js"></script>
                <script>
                    <? 
                        $fracColors = ["#0082ffb3" => ["LSPD", "RCSD", "LVPD", "SFPD", "FBI"],
                        "#ff9400ad" => ["CNN LS", "CNN LV", "CNN SF"],
                        "#fa3e3e8f" => ["LSMC", "LVMC", "JFMC", "SFMC"]];

                        $sortedFractions = [];

                        // Сначала создаем массив групп
                        $groups = [];
                        foreach ($fracColors as $color => $fractions) {
                            foreach ($fractions as $fraction) {
                                if (isset($json["fractions"][$fraction])) {
                                    $groups[$fraction] = $color; // сохраняем цвет для каждой фракции
                                }
                            }
                        }

                        // Теперь чередуем элементы из разных групп
                        $maxCount = 0;
                        foreach ($groups as $fraction => $color) {
                            if (isset($json["fractions"][$fraction])) {
                                $maxCount++;
                            }
                        }
                        $step = 0;

                        while ($step < $maxCount) {
                            foreach ($groups as $fraction => $color) {
                                if (isset($json["fractions"][$fraction])) {
                                    // Добавляем элемент в отсортированный массив с цветом
                                    $sortedFractions[$fraction] = [
                                        'allpoints' => $json["fractions"][$fraction]['allpoints'],
                                        'color' => $color
                                    ];
                                }
                            }
                            $step++;
                        }

                    ?>
                    ctx = document.getElementById('pointsChart').getContext('2d');
                    chart = new Chart(ctx, {
                        type: 'doughnut',
                        data: {
                            labels: [<?= implode(", ", array_map(function($k) { return "'$k'"; }, array_keys($sortedFractions))) ?>],
                            datasets: [{
                                data: [<?= rtrim(implode(", ", array_map(function($v) {
                                    return $v['allpoints'];
                                    }, $sortedFractions)), ", ");?>],
                                backgroundColor: [
                                    <? 
                                    foreach($sortedFractions as $k => $v) {
                                        echo "'{$v["color"]}', ";
                                    }  
                                    ?>
                                ]
                            }]
                        },
                        options: {
                            responsive: true,
                            plugins: {
                                legend: {
                                    position: 'none',
                                },
                                title: {
                                    display: false
                                }
                            }
                        }
                    });

                    
                    grafbox = document.getElementById('pointsChartBox');
                    resizeObserver = new ResizeObserver(entries => {
                        for (let entry of entries) {
                            chart.resize(); 
                        }
                    });

                    resizeObserver.observe(grafbox);

                    $('.copyLogs').click(function() {
                        let dateTimeText = $(this).closest('.list-group-item').find('.date-text').text();
                        let contentText = $(this).closest('.list-group-item').find('div.d-flex').clone().children('a').each(function() {
                            $(this).replaceWith($(this).text());
                        }).end().text().trim();
                        navigator.clipboard.writeText(dateTimeText + '   ' + contentText).then(function() {
                            round_success_noti(`Лог успешно скопирован в буфер обмена!`);
                        }, function(err) {
                            round_error_noti(`Произошла ошибка при копировании текста: ${err}`);
                        });
                    });

                    tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltips"]')
                    tooltipList = [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl))
                </script>
            <?} else { ?>
                <div class="position-absolute top-50 start-50 translate-middle text-center">
                    <h2>Данные случайной ситуации отсутствуют</h2>
                    <a href="/situactions.php" class="btn main-btn">Вернуться назад</a>
                </div>   
            <? }
        } else { ?>
            <div class="position-absolute top-50 start-50 translate-middle text-center">
                <h2>Случайная ситуация не найдена!</h2>
                <a href="/situactions.php" class="btn main-btn">Вернуться назад</a>
            </div>
        <? }
    }
?>
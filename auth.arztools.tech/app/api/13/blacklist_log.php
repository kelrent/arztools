<?php

    $stmt = $_SITE_BD->prepare("
    SELECT 
        b.*, 
        s.name AS server_name, 
        a.nickname AS admin_nick
    FROM 
        `blacklist_log` b
    LEFT JOIN 
        `servers` s ON JSON_UNQUOTE(JSON_EXTRACT(b.data, '$.server')) = s.number
    LEFT JOIN 
        `admins` a ON JSON_UNQUOTE(JSON_EXTRACT(b.data, '$.created_by')) = a.vk_id
    WHERE 
        b.id = :id
    LIMIT 1
    ");

    $stmt->execute([
        ':id' => $_POST['id']
    ]);

    $getInfo = $stmt->fetch(PDO::FETCH_LAZY);

    if(!$getInfo) {
      arz_post_exit("Не найдено данного действия в БД...");
    }


    $info = json_decode($getInfo['data'], true);

?>

            <table class="table table-bordered table-striped">
                <tbody>
                    <tr class="bg-gray-300">
                      <th colspan="2" class="text-uppercase">
                        Основное
                      </th>
                    </tr>
                    <tr>
                      <td class="fw-bold">
                        Тип ЧС
                      </td>
                      <td>
                        <?= ($info['type'] == "PROJECT" ? "ЧС Проекта" : ($info['type'] == "SERVER" ? "ЧС Сервера" : "ЧС Администрации")) ?>
                      </td>
                    </tr>

                    <tr>
                      <td class="fw-bold">
                        Никнейм
                      </td>
                      <td>
                        <?= $info['nickname'] ?> <a target="_blank" href="https://arizonarp.logsparser.info/?server_number=<?= $info['server'] ?>&sort=desc&player=<?= $info['id_acc'] ?>" class="text-muted">(ID: <?= $info['id_acc'] ?>)</a>
                      </td>
                    </tr>

                    <tr>
                      <td class="fw-bold">
                        Сервер
                      </td>
                      <td>
                        <?= $getInfo['server_name'] ?> (<?= $info['server'] ?>)
                      </td>
                    </tr>

                    <tr>
                      <td class="fw-bold">
                        Причина
                      </td>
                      <td>
                        <?= $info['reason'] ?>
                      </td>
                    </tr>

                    <tr>
                      <td class="fw-bold">
                        IP Адрес
                      </td>
                      <td>
                        <?= $info['ip'] ?>
                      </td>
                    </tr>
                    
                    <tr class="bg-gray-300">
                      <th colspan="2" class="text-uppercase">
                        Социальные сети
                      </th>
                    </tr>
                    
                    <tr>
                      <td class="fw-bold">
                        VK
                      </td>
                      <td>
                        <a target="_blank" href="https://vk.ru/id<?= $info['vk'] ?>" class="text-muted"><?= $info['vk'] ?></a>
                      </td>
                    </tr>

                    <tr>
                      <td class="fw-bold">
                        Discord
                      </td>
                      <td>
                        <?= $info['discord'] ?>
                      </td>
                    </tr>

                    <tr>
                      <td class="fw-bold">
                        Telegram
                      </td>
                      <td>
                        <?= $info['telegram'] ?>
                      </td>
                    </tr>


                    <tr class="bg-gray-300">
                      <th colspan="2" class="text-uppercase">
                        Информация о занесении
                      </th>
                    </tr>


                    <tr>
                      <td class="fw-bold">
                        Занес
                      </td>
                      <td>
                        <a target="_blank" href="/profile?id=<?= $info['created_by'] ?>" class="text-muted"><?= $getInfo['admin_nick'] ?></a>
                      </td>
                    </tr>

                    <tr>
                      <td class="fw-bold">
                        Дата занесения
                      </td>
                      <td>
                        <?= date("d.m.Y в H:i:s", strtotime($info['created_at'])) ?>
                      </td>
                    </tr>

                    <tr class="bg-gray-200">
                      <th colspan="2" class="text-uppercase">
                        Доказательства
                      </th>
                    </tr>

                    <tr>
                      <td colspan="2" class="text-uppercase">
                        <textarea class="form-control" rows="15" readonly><?= $info['description'] ?></textarea>
                      </td>
                    </tr>

                </tbody>
              </table>
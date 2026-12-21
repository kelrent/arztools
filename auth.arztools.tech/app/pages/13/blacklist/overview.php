<?php

    if(!$_GET['id']) {
      arz_redirect('/profile', true);
    }

    $stmt = $_SITE_BD->prepare("
      SELECT 
        b.*, 
        s.name AS server_name, 
        a.nickname AS admin_nick
      FROM 
        `blacklist` b
      LEFT JOIN 
        `servers` s ON b.server = s.number
      LEFT JOIN 
        `admins` a ON b.created_by = a.vk_id
      WHERE 
        b.id = :id
      LIMIT 1
    ");

    $stmt->execute([
        ':id' => $_GET['id']
    ]);

    $info = $stmt->fetch(PDO::FETCH_LAZY);

    if(!$info) {
      arz_redirect('/profile', true);
    }


  $stmt = $_SITE_BD->prepare("
      SELECT bl.*, a.nickname AS admin_nick, a.id AS admin_id
      FROM `blacklist_log` bl
      LEFT JOIN `admins` a ON bl.created_by = a.vk_id
      WHERE bl.blacklist = :id
      ORDER BY bl.`id` DESC
  ");
  $stmt->execute([':id' => $info['id']]);
  $logList = $stmt->fetchAll(PDO::FETCH_ASSOC);

?>


<div class="container py-5">
    <h1 class="mb-4 text-center text-uppercase">Черный список — Детали</h1>

    <div class="row">
      <div class="col-lg-6 mb-4">
        <div class="card shadow-sm">
          <div class="card-header text-white align-items-center">
            <div>
              <h3 class="card-title fw-bold mb-0">Информация о ЧС</h3>
              <span class="<?= $info['status'] == "ACTIVE" ? "text-white-50" : "text-danger" ?>">
                <?= 
                  ($info['status'] == "ACTIVE" ? "Пользователь имеет активный ЧС!" : "Пользователь амнистирован!")
                ?>
                
              </span>
            </div>
          </div>
          <div class="card-body">
            <div class="row">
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
                        <?= $info['server_name'] ?> (<?= $info['server'] ?>)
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
                        <a target="_blank" href="/profile?id=<?= $info['created_by'] ?>" class="text-muted"><?= $info['admin_nick'] ?></a>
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

                    <tr>
                      <td class="fw-bold">
                        Последнее изменение
                      </td>
                      <td>
                        <?= (
                          $logList[0]['action'] == 'CREATE' ? "Не изменялся" :
                          date("d.m.Y в H:i", strtotime($logList[0]['created_at'])) . ' <a target="_blank" href="/profile?id=' . $logList[0]['admin_id'] . '" class="text-muted">(' . $logList[0]['admin_nick'] . ')</a>'
                        ) ?>
                      </td>
                    </tr>

                    <tr class="bg-gray-300">
                      <th colspan="2" class="text-uppercase">
                        Доказательства
                      </th>
                    </tr>

                    <tr>
                      <td colspan="2" class="text-uppercase">
                        <textarea class="form-control" rows="15" readonly><?= htmlspecialchars($info['description']) ?></textarea>
                      </td>
                    </tr>

                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div class="col-lg-6 mb-4">
        <?php if($info['status'] == "ACTIVE"): ?> 
          <div class="col-lg mb-4">
            <div class="card shadow-sm h-full">
              <div class="card-header text-white">
                <div class="card-title m-0">
                    <h3 class="fw-bold m-0">Действия</h3>
                </div>
              </div>

              <div class="card-body">
                <div class="d-flex gap-2 mb-2">
                  <button class="btn btn-outline btn-outline-secondary flex-fill" type="button" data-bs-toggle="modal" data-bs-target="#editModal">Редактировать</button>
                  <button class="btn btn-outline btn-outline-danger flex-fill" id="amnesty" type="button">Амнистировать</button>
                </div>
                <div class="d-grid">
                  <button class="btn btn-outline btn-outline-warning" id="loadShinoaData" type="button">Выгрузить shinoa</button>
                </div>
              </div>

            </div>
          </div>
        <?php endif; ?>


          <div class="col-lg mb-4">
            <div class="card shadow-sm h-full">
              <div class="card-header text-white">
                <div class="card-title m-0">
                    <h3 class="fw-bold m-0">Лог действий</h3>
                </div>
              </div>
              <div class="card-body">
                <table class="table table-sm table-bordered table-striped">
                  

                  <tbody>
                    <?php 
                        
                        foreach($logList as $log):
                    ?>
                    <tr>
                      <td><?= date("d.m.Y в H:i:s", strtotime($log['created_at'])) ?></td>
                      <td><?= ($log['action'] == 'CREATE' ? "Создание" : ($log['action'] == "EDIT" ? "Изменение" : "Амнистирован"))  ?> от <a target="_blank" href="/profile?id=<?= $logList[0]['admin_id'] ?>" class="text-muted">(<?= $logList[0]['admin_nick'] ?>)</a></td>
                      <td>
                        <span class="text-warning open-details" data-id="<?= $log['id'] ?>">Подробнее</span>
                      </td>
                    </tr>
                    <?php endforeach; ?>
                  </tbody>
                </table>
              </div>
            </div>
        </div>


        <div class="col-lg mb-4 d-none" id="shinoa-info">
          <div class="card shadow-sm h-full">
            <div class="card-header text-white">
              <div class="card-title m-0">
                  <h3 class="fw-bold m-0">Информация из shinoa</h3>
              </div>
            </div>
            <div class="card-body">
              <div id="shinoaSpinner" class="spinner-border text-primary d-none" role="status">
                <span class="visually-hidden">Loading...</span>
              </div>
              <table class="table table-sm table-bordered table-striped d-none" id="shinoaTable">
                <tbody>
                </tbody>
              </table>
            </div>
          </div>
        </div>



        <div class="modal fade" id="editModal" tabindex="-1" aria-hidden="true">
          <div class="modal-dialog modal-lg">
            <div class="modal-content">
              <form id="editBlacklistForm">
                <div class="modal-header">
                  <h5 class="modal-title">Редактирование ЧС</h5>
                  <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body">
                  <table class="table table-bordered table-striped">
                    <tbody>
                      <tr class="bg-gray-300"><th colspan="2">Основное</th></tr>

                      <tr>
                        <td class="fw-bold">Тип ЧС</td>
                        <td>
                          <select name="type" class="form-select">
                            <option value="PROJECT" <?= $info['type'] == "PROJECT" ? "selected" : "" ?>>ЧС Проекта</option>
                            <option value="SERVER" <?= $info['type'] == "SERVER" ? "selected" : "" ?>>ЧС Сервера</option>
                            <option value="ADMIN" <?= $info['type'] == "ADMIN" ? "selected" : "" ?>>ЧС Администрации</option>
                          </select>
                        </td>
                      </tr>

                      <tr>
                        <td class="fw-bold">Никнейм</td>
                        <td>
                          <input type="text" name="id" class="d-none" value="<?= htmlspecialchars($info['id']) ?>">
                          <input type="text" name="nickname" class="form-control" value="<?= htmlspecialchars($info['nickname']) ?>">
                        </td>
                      </tr>

                      <tr>
                        <td class="fw-bold">ID Аккаунта</td>
                        <td>
                          <input type="text" name="id_acc" class="form-control" value="<?= htmlspecialchars($info['id_acc']) ?>">
                        </td>
                      </tr>
                      <?php 
                        $stmt = $_SITE_BD->prepare("SELECT * FROM `servers` WHERE number > 0");
                        $stmt->execute();

                        $_SERVER_INFO = $stmt->fetchAll();
                      ?>
                      <tr>
                        <td class="fw-bold">Сервер</td>
                        <td>
                          <select class="form-select" id="server" name="server" required>
                              <option value="">Выберите сервер</option>
                              <?php 
                                  foreach ($_SERVER_INFO as $server):
                              ?>
                                  <option value="<?= $server['number'] ?>" <?= ($server['number'] == $info['server'] ? "selected" : "") ?>><?= $server['full_name'] ?></option>
                              <?php endforeach; ?>
                          </select>
                        </td>
                      </tr>

                      <tr>
                        <td class="fw-bold">Причина</td>
                        <td>
                          <input type="text" name="reason" class="form-control" value="<?= htmlspecialchars($info['reason']) ?>">
                        </td>
                      </tr>

                      <tr>
                        <td class="fw-bold">IP Адрес</td>
                        <td>
                          <input type="text" name="ip" class="form-control" value="<?= $info['ip'] ?>">
                        </td>
                      </tr>

                      <tr class="bg-gray-300"><th colspan="2">Социальные сети</th></tr>

                      <tr>
                        <td class="fw-bold">VK</td>
                        <td>
                          <input type="text" name="vk" class="form-control" value="<?= $info['vk'] ?>">
                        </td>
                      </tr>

                      <tr>
                        <td class="fw-bold">Discord</td>
                        <td>
                          <input type="text" name="discord" class="form-control" value="<?= $info['discord'] ?>">
                        </td>
                      </tr>

                      <tr>
                        <td class="fw-bold">Telegram</td>
                        <td>
                          <input type="text" name="telegram" class="form-control" value="<?= $info['telegram'] ?>">
                        </td>
                      </tr>

                      <tr class="bg-gray-300"><th colspan="2">Доказательства</th></tr>

                      <tr>
                        <td colspan="2">
                          <textarea name="description" class="form-control" rows="10"><?= htmlspecialchars($info['description']) ?></textarea>
                        </td>
                      </tr>

                    </tbody>
                  </table>
                </div>
                <div class="modal-footer">
                  <input type="hidden" name="id" value="<?= $info['id'] ?>">
                  <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Отмена</button>
                  <button type="submit" class="btn btn-success">Сохранить</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>



        <div class="modal fade" id="detailsModal" tabindex="-1" aria-hidden="true">
          <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div class="modal-content">
              <div class="modal-header">
                <h5 class="modal-title">Детали записи до редактирования</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
              </div>
              <div class="modal-body">
                <div id="modalSpinner" class="text-center my-5">
                  <div class="spinner-border text-white" role="status">
                    <span class="visually-hidden">Загрузка...</span>
                  </div>
                </div>
                <div id="modalContent" style="display: none;"></div>
              </div>
            </div>
          </div>
        </div>


    </div>
</div>


<script>

  $(document).ready(function () {
    $('.open-details').on('click', function () {
      const entryId = $(this).data('id');

      $('#modalContent').hide().html('');
      $('#modalSpinner').show();

      const modal = new bootstrap.Modal(document.getElementById('detailsModal'));
      modal.show();

      $.ajax({
        url: '/api/blacklist_log', 
        type: 'POST',
        data: { id: entryId },
        success: function (response) {
          $('#modalContent').html(response).fadeIn();
          $('#modalSpinner').hide();
        },
        error: function () {
          $('#modalContent').html('<div class="alert alert-danger">Ошибка загрузки данных</div>').fadeIn();
          $('#modalSpinner').hide();
        }
      });
    });
  });
</script>

<script>
document.getElementById("editBlacklistForm").addEventListener("submit", function(e) {
  e.preventDefault();

  const form = $(this);

  $.ajax({
    url: '/api/blacklist_update',
    method: 'POST',
    data: form.serialize(),
    success: function(data) {
      if (data === 'ok') {
        location.reload();
      } else {
        Swal.fire({
          text: data,
          icon: "warning",
          confirmButtonText: "Хорошо",
          customClass: {
            confirmButton: "btn btn-outline btn-outline-dashed btn-outline-warning btn-active-light-warning"
          }
        });
      }
    },
    error: function() {
      Swal.fire({
        text: "Не удалось отправить запрос",
        icon: "error",
        confirmButtonText: "Ок",
        customClass: {
          confirmButton: "btn btn-outline btn-outline-danger btn-active-light-danger"
        }
      });
    }
  });
});
</script>


<script>
  $('#amnesty').on('click', function () {
      $.ajax({
        url: '/api/blacklist_amnesty',
        method: 'POST',
        data: { id: <?= $_GET['id'] ?> },
        success: function(data) {
          if (data === 'ok') {
            location.reload();
          } else {
            Swal.fire({
              text: data,
              icon: "warning",
              confirmButtonText: "Хорошо",
              customClass: {
                confirmButton: "btn btn-outline btn-outline-dashed btn-outline-warning btn-active-light-warning"
              }
            });
          }
        },
        error: function() {
          Swal.fire({
            text: "Не удалось отправить запрос",
            icon: "error",
            confirmButtonText: "Ок",
            customClass: {
              confirmButton: "btn btn-outline btn-outline-danger btn-active-light-danger"
            }
          });
        }
      });
  });
</script>

<script>
  function buildAttachmentTable(title, items) {
    if (!items || !items.length) {
      return `
        <tr class="bg-gray-300"><th colspan="2" class="text-uppercase">${title}</th></tr>
        <tr><td colspan="2">Отсутствуют</td></tr>
      `;
    }

    const rows = items.map(i => 
      `<tr><td>${i.nick}</td><td>Сервер №${i.server}</td></tr>`
    ).join('');

    return `
      <tr><th colspan="2" class="text-uppercase">${title}</th></tr>
      ${rows}
    `;
  }


  $('#loadShinoaData').on('click', function () {
    $('#shinoa-info').removeClass('d-none');
    $('#shinoaSpinner').removeClass('d-none');
    $(this).prop('disabled', true);
    
    $.ajax({
      url: 'https://api.arztools.tech/v1/logs/user/blacklist',
      method: 'POST',
      headers: {
        'Authorization': 'Bearer <?= $_USER_ID['token'] ?>',
        'Content-Type': 'application/json'
      },
      data: JSON.stringify({ nick: "<?= $info['nickname'] ?>", server: <?= $info['server'] ?>, id: <?= $_GET['id'] ?> }),
      success: function (data) {
        const tbody = $('#shinoa-info tbody');
        tbody.empty();
        $('#shinoaTable').removeClass('d-none');
        $('#loadShinoaData').addClass('d-none');
        
        tbody.append(`
          <tr class="bg-gray-300"><th colspan="2" class="text-uppercase">Аккаунт</th></tr>
          <tr><td class="fw-bold">Никнейм</td><td>${data.name} <span class="text-muted">(${data.id})</span></td></tr>
          <tr><td class="fw-bold">Почта</td><td>${data.social?.email || '—'}</td></tr>
          <tr><td class="fw-bold">Регистрационный IP</td><td>${data.ip?.reg_ip || '—'}</td></tr>
          <tr><td class="fw-bold">Последний IP</td><td>${data.ip?.last_ip || '—'}</td></tr>
          <tr><td class="fw-bold">Дата регистрации</td><td>${data.login || '—'}</td></tr>
          <tr><td class="fw-bold">Донат</td><td>${data.money?.donate || 0}</td></tr>
          <tr><td class="fw-bold">Всего денег</td><td>~${Number(data.money?.all || 0).toLocaleString()}</td></tr>
        `);

        const vk = data.attachments?.vk?.map(v => v.nick).join(', ') || 'Отсутствуют';
        const mail = data.attachments?.email?.map(e => e.nick).join(', ') || 'Отсутствуют';
        const tg = data.attachments?.telegram?.map(t => t.nick).join(', ') || 'Отсутствуют';

        tbody.append(
          buildAttachmentTable('Привязка VK', data.attachments?.vk),
          buildAttachmentTable('Привязка Mail', data.attachments?.email),
          buildAttachmentTable('Привязка Telegram', data.attachments?.telegram)
        );

        if (Array.isArray(data.punish) && data.punish.length) {
          const punishItems = data.punish.map(p => 
            `<li><strong>${p.date}</strong>: ${p.reason}</li>`
          ).join('');

          tbody.append(`
            <tr class="bg-gray-300"><th colspan="2" class="text-uppercase">Наказания</th></tr>
            <tr><td colspan="2"><div style="max-height: 300px; overflow-y: auto;"><ul class="mb-0 ps-3" style="list-style: disc;">${punishItems}</ul></div></td></tr>
          `);
        }

        $('.col-lg.mb-4').removeClass('d-none');

          $.ajax({
            url: '/api/blacklist_shinoa',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({
              id: <?= $_GET['id'] ?>,
              data: data
            }),
            success: function () {
              console.log('Отправлено на /api/blacklist_shinoa');
            },
            error: function (err) {
              console.error('Ошибка при отправке в /api/blacklist_shinoa:', err);
            }
          });
      },
      error: function (xhr) {
        const tbody = $('#shinoa-info tbody');
        tbody.empty();
        $('#shinoaTable').removeClass('d-none');
        tbody.html(`<tr><td colspan="2" class="text-danger">Ошибка при получении данных: ${xhr.status}, обратитесь к <a target="_blank" class="fw-bold text-danger" href="https://vk.ru/luxfero">LUXFERO</a></td></tr>`);
        $('.col-lg.mb-4').removeClass('d-none');
      },
      complete: function () {
        $('#shinoaSpinner').addClass('d-none');
        $('#loadShinoaData').prop('disabled', false);
      }
    });
  });
</script>
<div class="d-flex flex-column flex-column-fluid">
    <div id="kt_app_content" class="app-content flex-column-fluid py-3 py-lg-6">
        <div id="kt_app_content_container" class="app-container container-xxl">
            <div class="card mb-5 mb-xl-10">
                <div class="card-body py-9">
                    
                    <div class="d-flex flex-column align-items-center justify-content-center mb-5">
                        <div class="text-center">
                            <h1 class="text-uppercase mb-1">ЧЕРНЫЙ СПИСОК</h1>
                            <h2 class="text-uppercase mb-3 mb-md-0">
                                <?= isset($_GET['project']) ? "Проекта" : (isset($_GET['server']) ? "Сервера" : "Администрации") ?>
                            </h2>
                        </div>

                        <div class="d-none d-md-block position-absolute end-0 me-10">
                            <a class="btn btn-danger" href="/add_blacklist">
                                Добавить в ЧС
                            </a>
                        </div>

                        <div class="d-block d-md-none mt-4 w-100 text-center">
                            <a class="btn btn-danger" href="/add_blacklist">
                                Добавить в ЧС
                            </a>
                        </div>
                    </div>

                    <div class="row mb-4">
                        <div class="col-md-6 mb-2">
                            <select id="amnestyFilter" class="form-select">
                                <option value="">Все записи</option>
                                <option value="true">Только амнистированные</option>
                                <option value="false" selected>Без амнистии</option>
                            </select>
                        </div>
                        <div class="col-md-6 mb-2">
                            <?php 
                                $stmt = $_SITE_BD->prepare("SELECT * FROM `servers` WHERE number > 0");
                                $stmt->execute();

                                $_SERVER_INFO = $stmt->fetchAll();
                            ?>
                            <select id="serverFilter" class="form-select">
                                <option value="">Все серверы</option>
                                <?php 
                                    foreach ($_SERVER_INFO as $server):
                                ?>
                                    <option value="<?= $server['name'] ?>" <?= ($server['number'] == $_USER['server_id'] ? "selected" : "") ?>><?= $server['full_name'] ?></option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        <div class="col-lg mb-2">
                            <input type="text" id="blacklistSearch" class="form-control" placeholder="Поиск по таблице...">
                        </div>
                    </div>
                    <div class="table-responsive">
                        <table id="blacklistTable" class="table table-bordered table-hover align-middle text-center">
                            <thead class="table-dark">
                                <tr class="text-center">
                                    <th>ID</th>
                                    <th>Тип</th>
                                    <th>Никнейм</th>
                                    <th>Сервер</th>
                                    <th>Причина</th>
                                    <th>VK</th>
                                    <th>Discord ID</th>
                                    <th>Дата</th>
                                    <th>Действия</th>
                                </tr>
                            </thead>
                            <tbody></tbody>
                        </table>
                    </div>

                </div>
            </div>
        </div>
    </div>
</div>


<script>
$(document).ready(function () {
    table.column(9).search('false').draw();
    const table = $('#blacklistTable').DataTable({
        ajax: {
            url: '/api/blacklist',
            type: "POST",
            data: {
                type: "<?= isset($_GET['project']) ? "PROJECT" : (isset($_GET['server']) ? "SERVER" : "ADMIN") ?>"
            },
            error: function (xhr, status, error) {
                console.error('Ошибка при загрузке данных в DataTable:', error);
                console.log('Статус:', status);
                console.log('Ответ сервера:', xhr.responseText);

                $('#blacklistTable').html(`
                    <tr>
                        <td colspan="9" class="text-center text-danger">
                            Ошибка загрузки данных. Попробуйте позже.
                        </td>
                    </tr>
                `);
            }
        },
        columns: [
            { data: 'id' },
            { data: 'type' },
            { 
                data: null,
                render: function(data, type, row) {
                    return `${row.nickname} <span class="text-muted">(${row.account_id})</span>`;
                }
            },
            { data: 'server' },
            { data: 'reason' },
            {
                data: 'vk',
                render: data => data ? `<a href="${data}" target="_blank">VK</a>` : '-'
            },
            { data: 'discord' },
            { data: 'date' },
            {
                data: 'link',
                render: data => `<a href="${data}">Перейти</a>`,
                orderable: false,
                searchable: false
            },
            { data: 'amnesty', visible: false }
        ],

        language: {
            url: "//cdn.datatables.net/plug-ins/1.13.6/i18n/ru.json"
        }
    });

    $('#blacklistSearch').on('keyup', function () {
        table.search(this.value).draw();
    });

    $('#serverFilter').on('change', function () {
        const val = $.fn.dataTable.util.escapeRegex($(this).val());
        table.column(3).search(val, true, false).draw();
    });

    const initialServer = $('#serverFilter').val();
    if (initialServer) {
        const val = $.fn.dataTable.util.escapeRegex(initialServer);
        table.column(3).search(val, true, false).draw();
    }

    $('#amnestyFilter').on('change', function () {
        const val = $(this).val();
        table.column(9).search(val).draw();
    });
});
</script>
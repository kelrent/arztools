<?php
    if($_USER['access'] < 3) {
        arz_get_exit('У Вас нет доступа к этому разделу');
    }
?>

<div class="d-flex flex-column flex-column-fluid">
    <div id="kt_app_content" class="app-content flex-column-fluid py-3 py-lg-6">
        <div id="kt_app_content_container" class="app-container container-xxl">
            <div class="card mb-5 mb-xl-10">
                <div class="card-body py-9">
                    <h1 class="text-center text-uppercase mb-10">
                        Черный список
                    </h1> 

                    <form id="blacklistForm" class="px-6">
                        <div class="row mb-3">
                            <div class="col-md-6">
                                <label for="blacklistType" class="form-label">Тип черного списка</label>
                                <select class="form-select" name="type" id="blacklistType" required>
                                    <option value="">Выберите тип</option>
                                    <option value="project">ЧС Проекта</option>
                                    <option value="server">ЧС Сервера</option>
                                    <option value="admin">ЧС Администрации</option>
                                </select>
                            </div>
                            <div class="col-md-6">
                                <label for="server" class="form-label">Игровой сервер</label>

                                <?php 
                                        $stmt = $_SITE_BD->prepare("SELECT * FROM `servers` WHERE number > 0");
                                        $stmt->execute();

                                        $_SERVER_INFO = $stmt->fetchAll();
                                ?>
                                <select class="form-select" id="server" name="server" required>
                                    <option value="">Выберите сервер</option>
                                    <?php 
                                        foreach ($_SERVER_INFO as $server):
                                    ?>
                                        <option value="<?= $server['number'] ?>"><?= $server['full_name'] ?></option>
                                    <?php endforeach; ?>
                                </select>
                            </div>
                        </div>

                        <div class="row mb-3">
                            <div class="col-md-4">

                                <label for="nickname" class="form-label">Никнейм нарушителя</label>
                                <input type="text" class="form-control" name="nickname" id="nickname" placeholder="Введите никнейм" required>
                            
                            </div>
                            <div class="col-md-4">
                                <label for="accountId" class="form-label">ID Аккаунта</label>
                                <input type="number" class="form-control" name="id" id="accountId" placeholder="Введите ID" required>
                            </div>
                            <div class="col-md-4">
                                <label for="ip" class="form-label">IP Адрес</label>
                                <input type="text" class="form-control" name="ip" id="ip" placeholder="Введите IP" required>
                            </div>
                        </div>

                        <div class="row mb-3">
                            <div class="col-md-4">
                                <label for="vk" class="form-label">Страница VK (опционально)</label>
                                <input type="number" class="form-control" id="vk" name="vk" placeholder="Например: 133031610">
                            </div>
                            <div class="col-md-4">
                                <label for="discord" class="form-label">Discord ID (опционально)</label>
                                <input type="number" class="form-control" id="discord" name="discord" placeholder="Например: 945333827025371147">
                            </div>
                            <div class="col-md-4">
                                <label for="telegram" class="form-label">Telegram ID (опционально)</label>
                                <input type="number" class="form-control" id="telegram" name="telegram" placeholder="Например: 843978960">
                            </div>
                        </div>

                        <div class="mb-3">
                            <label for="reason" class="form-label">Причина занесения</label>
                            <input type="text" class="form-control" id="reason" name="reason" placeholder="Краткая причина" required>
                        </div>

                        <div class="mb-10">
                            <label for="evidence" class="form-label">Доказательства</label>
                            <textarea class="form-control" id="evidence" rows="5" name="description" placeholder="Опишите или вставьте ссылки на доказательства" required></textarea>
                        </div>

                        <div class="d-flex flex-center">
                            <button type="submit" class="btn btn-outline btn-outline-danger col-md-4" id="submitButton">
                                <span class="indicator-label">Добавить в ЧС</span>
                                <span class="indicator-progress" style="display: none;">
                                    Отправка... <span class="spinner-border spinner-border-sm align-middle ms-2"></span>
                                </span>
                            </button>
                        </div>
                    </form>

                </div>
            </div>
        </div>
    </div>
</div>

<script>
document.getElementById("blacklistForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const button = document.getElementById("submitButton");
    const indicatorLabel = button.querySelector(".indicator-label");
    const indicatorProgress = button.querySelector(".indicator-progress");


    indicatorLabel.style.display = "none";
    indicatorProgress.style.display = "inline-block";
    button.disabled = true;


    const form = $(this);

    $.ajax({
        url: "/api/add_blacklist", 
        type: "POST",
        data: form.serialize(),
        success: function(response) {
            indicatorLabel.style.display = "inline-block";
            indicatorProgress.style.display = "none";
            button.disabled = false;

            if (response.trim().toLowerCase() === "ok") {
                Swal.fire({
                    text: "Пользователь успшено внесён в ЧС",
                    icon: "success",
                    confirmButtonText: "Хорошо",
                    customClass: {
                        confirmButton: "btn btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger"
                    }
                });
                form[0].reset();
            } else {
                Swal.fire({
                    text: response,
                    icon: "warning",
                    confirmButtonText: "Хорошо",
                    customClass: {
                        confirmButton: "btn btn-outline btn-outline-dashed btn-outline-warning btn-active-light-warning"
                    }
                });
            }
        },
        error: function(xhr) {
            indicatorLabel.style.display = "inline-block";
            indicatorProgress.style.display = "none";
            button.disabled = false;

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
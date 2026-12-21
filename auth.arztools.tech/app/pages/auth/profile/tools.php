<div class="card mb-5 mb-xl-10" id="kt_profile_details_view">
    <div class="card-header d-flex justify-content-between align-items-center">
        <div class="card-title">
            <h3 class="fw-bold mb-0">Игровые аккаунты</h3>
        </div>
        <div>
            <span class="text-secondary fw-semibold cursor-pointer" data-bs-toggle="tooltip"
                title="Привязка аккаунта происходит автоматически при первом входе на сервер, используя Arizona Tools. Вручную привязать аккаунт нельзя">
                Как привязать аккаунт?
            </span>
        </div>
    </div>

    <div class="card-body text-center p-0" id="tools_userlist">
        <span class="spinner-border text-primary m-5" role="status"></span>
    </div>
</div>

<script>
    (function () {
        window.untieAccount = (id, nick, server) => {
            Swal.fire({
                text: `Вы уверены, что хотите отвязать аккаунт ${nick} с сервера №${server}`,
                icon: "warning",
                buttonsStyling: false,
                showCancelButton: true,
                cancelButtonText: "Отмена",
                confirmButtonText: "Отвязать",
                customClass: {
                    confirmButton: "btn btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger",
                    cancelButton: "btn btn-outline btn-outline-dashed btn-outline-secondary btn-active-light-secondary"
                }
            }).then((r) => {
                if (r.isConfirmed) {
                    $.post('api/untie_tools', {
                        id
                    })
                        .then((data) => {
                            if (data === 'ok') {
                                Swal.fire({
                                    text: `Аккаунт ${nick} с сервера №${server} успешно отвязан!`,
                                    icon: "success",
                                    confirmButtonText: "Супер!",
                                    customClass: {
                                        confirmButton: "btn btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger"
                                    }
                                }).then(() => {
                                    updateToolsTable();
                                });
                            } else {
                                Swal.fire({
                                    text: data,
                                    icon: "warning",
                                    confirmButtonText: "Понятно",
                                    customClass: {
                                        confirmButton: "btn btn-outline btn-outline-dashed btn-outline-warning btn-active-light-warning"
                                    }
                                });
                            }
                        })
                        .catch((err) => {
                            console.log(err);
                            Swal.fire({
                                text: `Произошла техническая ошибка, обратитесь к разработчикам`,
                                icon: "danger",
                                confirmButtonText: "Ну и ну..",
                                customClass: {
                                    confirmButton: "btn btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger"
                                }
                            });
                        });
                }
            });
        };

        const updateToolsTable = () => {
            $('#tools_userlist').html(`
                <span class="spinner-border text-primary m-5" role="status"></span>
            `);

            $.get('/tables?type=tools_list&user=<?= $_FIND_ID["id"] ?>', null, (data) => {
                $('#tools_userlist').html(data);
            });
        };

        $(document).ready(() => {
            updateToolsTable();
            var tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
            tooltipTriggerList.map(function (tooltipTriggerEl) {
                return new bootstrap.Tooltip(tooltipTriggerEl);
            });
        });
    })();
</script>
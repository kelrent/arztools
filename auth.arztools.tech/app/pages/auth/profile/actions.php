<div class="card mb-5 mb-xl-10" id="kt_profile_details_view">
    <div class="card-header">
        <div class="card-title">
            <h3 class="fw-bold">Лог действий</h3>
        </div>
    </div>
    <div class="card-body text-center py-0" id="user_actions">
        <span class="spinner-border text-primary m-5" role="status"></span>
    </div>
</div>

<script>
    (function () {
        window.deleteEntry = (logId) => {
            Swal.fire({
                text: "Вы уверены, что хотите удалить запись?",
                icon: "warning",
                buttonsStyling: false,
                showCancelButton: true,
                cancelButtonText: "Отмена",
                confirmButtonText: "Удалить",
                customClass: {
                    confirmButton: "btn btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger",
                    cancelButton: "btn btn-outline btn-outline-dashed btn-outline-secondary btn-active-light-secondary"
                }
            }).then((r) => {
                if (r.isConfirmed) {
                    $.post('api/delete_entry', { id: logId })
                        .done((data) => {
                            if (data === 'ok') {
                                Swal.fire({
                                    text: "Запись успешно удалена!",
                                    icon: "success",
                                    confirmButtonText: "Хорошо",
                                    customClass: {
                                        confirmButton: "btn btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger"
                                    }
                                }).then(updateActionsTable);
                            } else {
                                Swal.fire({
                                    text: data || "Не удалось удалить запись.",
                                    icon: "warning",
                                    confirmButtonText: "Хорошо",
                                    customClass: {
                                        confirmButton: "btn btn-outline btn-outline-dashed btn-outline-warning btn-active-light-warning"
                                    }
                                });
                            }
                        })
                        .fail(() => {
                            Swal.fire({
                                text: "Произошла техническая ошибка. Попробуйте позже или обратитесь к разработчикам.",
                                icon: "error",
                                confirmButtonText: "Хорошо",
                                customClass: {
                                    confirmButton: "btn btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger"
                                }
                            });
                        });
                }
            });
        };

        function updateActionsTable() {
            $('#user_actions').html(`
                <span class="spinner-border text-primary m-5" role="status"></span>
            `);

            $.get('/tables?type=user_actions&user=<?= (int) $_FIND_ID["id"] ?>', null, (data) => {
                $('#user_actions').replaceWith(data);
            });
        }

        $(document).ready(() => updateActionsTable());
    })();
</script>
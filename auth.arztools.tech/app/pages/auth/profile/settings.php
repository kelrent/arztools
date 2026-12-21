<div class="card mb-5 mb-xl-10" id="sessions_container">
    <div class="card-header">
        <div class="card-title">
            <h3 class="fw-bold">Активные сессии</h3>
        </div>
    </div>
    <div class="card-body text-center py-0" id="sessions_body">
        <span class="spinner-border text-primary m-5" role="status"></span>
    </div>
</div>

<div class="card mb-5 mb-xl-10" id="kt_profile_details_view">
    <div class="card-header">
        <div class="card-title m-0">
            <h3 class="fw-bold m-0">Привязки профиля</h3>
        </div>
    </div>

    <div class="table-responsive">
        <table class="table align-middle table-row-bordered table-row-solid gy-4 gs-9">
            <tbody class="fw-semibold text-gray-600">
                <tr>
                    <td>
                        <span class="d-inline-flex align-items-center">
                            <span class="d-inline-flex justify-content-center align-items-center me-5"
                                style="width: 2rem; height: 2rem;">
                                <i class="fab fa-vk fs-2"></i>
                            </span>
                            VK
                        </span>
                    </td>
                    <td>
                        <?php if (!is_null($_FIND_ID['vk_id'])): ?>
                            <a href="https://vk.ru/id<?= (int) $_FIND_ID['vk_id'] ?>" target="_blank"
                                class="text-hover-primary">
                                <?= htmlspecialchars($_FIND_ID['vk_name']) ?>
                            </a>
                        <?php else: ?>
                            <span class="text-muted">Не привязано</span>
                        <?php endif; ?>
                    </td>
                    <td class="text-end">
                        <?php if (!is_null($_FIND_ID['vk_id'])): ?>
                            <a href="#" onclick="untieService(this, 'vk', <?= (int) $_FIND_ID['id'] ?>); return false;"
                                class="btn btn-sm btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger">Отвязать</a>
                        <?php endif; ?>
                    </td>
                </tr>
                <tr>
                    <td>
                        <span class="d-inline-flex align-items-center">
                            <span class="d-inline-flex justify-content-center align-items-center me-5"
                                style="width: 2rem; height: 2rem;">
                                <i class="fab fa-discord fs-2"></i>
                            </span>
                            Discord
                        </span>
                    </td>
                    <td>
                        <?php if (!is_null($_FIND_ID['ds_id'])): ?>
                            @<?= htmlspecialchars($_FIND_ID['ds_name']) ?>
                        <?php else: ?>
                            <span class="text-muted">Не привязано</span>
                        <?php endif; ?>
                    </td>
                    <td class="text-end">
                        <?php if (!is_null($_FIND_ID['ds_id'])): ?>
                            <a href="#" onclick="untieService(this, 'discord', <?= (int) $_FIND_ID['id'] ?>); return false;"
                                class="btn btn-sm btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger">Отвязать</a>
                        <?php endif; ?>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</div>

<div class="card mb-5 mb-xl-10 border-danger border-dashed bg-danger bg-opacity-5" id="kt_account_deactivation">
    <div class="card-header">
        <div class="card-title m-0">
            <h3 class="fw-bold m-0 text-danger">Деактивация аккаунта</h3>
        </div>
    </div>
    <div class="card-body">
        <div class="row align-items-start">
            <div class="col-12 col-lg-9">
                <div class="d-flex align-items-start">
                    <i class="ki-duotone ki-information-3 fs-3x text-danger me-3 me-lg-4 flex-shrink-0">
                        <span class="path1"></span>
                        <span class="path2"></span>
                        <span class="path3"></span>
                    </i>
                    <div class="flex-grow-1">
                        <p class="mb-0 text-danger">
                            Это действие навсегда отключит ваш аккаунт и удалит все привязанные к нему соц.сети, а так же игровые аккаунты.<br />Обратите внимание, что это действие необратимо! Но вы всегда сможете создать новый аккаунт.
                        </p>
                    </div>
                </div>
            </div>
            <div class="col-12 col-lg-3 mt-3 mt-lg-0">
                <div class="d-flex justify-content-end">
                    <button type="button" class="btn btn-danger" onclick="deactivateAccount(this)">
                        Деактивировать аккаунт
                    </button>
                </div>
            </div>
        </div>
    </div>
</div>

<script>
    function deleteSession(button, sessionId) {
        button.disabled = true;

        Swal.fire({
            text: `Вы уверены, что хотите удалить сессию?`,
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
                $.post('api/delete_session', {
                        id: sessionId
                    })
                    .then((data) => {
                        if (data === 'ok') {
                            Swal.fire({
                                text: `Сессия успешно удалена!`,
                                icon: "success",
                                confirmButtonText: "Супер!",
                                customClass: {
                                    confirmButton: "btn btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger"
                                }
                            }).then(() => updateSettingsTable());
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
                    .catch(() => {
                        Swal.fire({
                            text: `Произошла техническая ошибка, обратитесь к разработчикам`,
                            icon: "error",
                            confirmButtonText: "Ну и ну..",
                            customClass: {
                                confirmButton: "btn btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger"
                            }
                        });
                    })
                    .finally(() => {
                        button.disabled = false;
                    });
            } else {
                button.disabled = false;
            }
        });
    }

    function updateSettingsTable() {
        $('#sessions_body').html(`
            <span class="spinner-border text-primary m-5" role="status"></span>
        `);
        $.get('/tables?type=user_sessions&user=<?= (int) $_FIND_ID["id"] ?>', null, (data) => {
            $('#sessions_body').replaceWith(data);
        });
    }

    function untieService(button, type, profileId) {
        Swal.fire({
            text: `Вы уверены, что хотите отвязать ${type === 'vk' ? 'VK' : 'Discord'}?`,
            icon: "warning",
            buttonsStyling: false,
            showCancelButton: true,
            cancelButtonText: "Отмена",
            confirmButtonText: "Отвязать",
            customClass: {
                confirmButton: "btn btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger",
                cancelButton: "btn btn-outline btn-outline-dashed btn-outline-secondary btn-active-light-secondary"
            }
        }).then((result) => {
            if (result.isConfirmed) {
                button.disabled = true;

                $.post('api/untie_service', {
                        type: type,
                        profile: profileId
                    })
                    .then((data) => {
                        if (data === 'ok') {
                            Swal.fire({
                                text: `Сервис успешно отвязан! Страница будет перезагружена`,
                                icon: "success",
                                confirmButtonText: "Хорошо",
                                customClass: {
                                    confirmButton: "btn btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger"
                                }
                            }).then(() => location.reload());
                        } else {
                            Swal.fire({
                                text: data,
                                icon: "warning",
                                confirmButtonText: "Понятно",
                                customClass: {
                                    confirmButton: "btn btn-outline btn-outline-dashed btn-outline-warning btn-active-light-warning"
                                }
                            });
                            button.disabled = false;
                        }
                    })
                    .catch(() => {
                        Swal.fire({
                            text: `Произошла техническая ошибка, обратитесь к разработчикам`,
                            icon: "error",
                            confirmButtonText: "Ну и ну..",
                            customClass: {
                                confirmButton: "btn btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger"
                            }
                        });
                        button.disabled = false;
                    });
            }
        });
    }

    function deactivateAccount(button) {
        Swal.fire({
            title: '<span class="text-danger fw-bold fs-1">Деактивация аккаунта</span>',
            html: `
                <div class="text-center mb-5">
                    <div class="mb-2">
                        <i class="ki-duotone ki-user fs-1 text-muted">
                            <span class="path1"></span>
                            <span class="path2"></span>
                            <span class="path3"></span>
                            <span class="path4"></span>
                        </i>
                    </div>
                    <h3 class="fw-bold mb-1"><?= htmlspecialchars($_FIND_ID['login']) ?></h3>
                </div>
                <div>
                    <label class="form-label fw-bold mb-3">Для подтверждения введите ваш логин:</label>
                    <input type="text" id="loginInput" class="form-control shadow-none" placeholder="<?= htmlspecialchars($_FIND_ID['login']) ?>" oninput="checkLoginInput()">
                </div>
            `,
            showCancelButton: true,
            cancelButtonText: 'Отмена',
            confirmButtonText: 'Деактивировать аккаунт',
            buttonsStyling: false,
            customClass: {
                confirmButton: 'btn btn-danger btn-outline btn-outline-danger btn-active-light-danger',
                cancelButton: 'btn btn-outline btn-outline-dashed btn-outline-secondary btn-active-light-secondary',
                popup: 'swal2-popup',
                actions: 'swal2-actions'
            },
            focusConfirm: false,
            didOpen: () => {
                const confirmButton = document.querySelector('.swal2-confirm');
                confirmButton.disabled = true;
                confirmButton.style.opacity = '0.5';
            },
            preConfirm: () => {
                const loginValue = document.getElementById('loginInput').value;
                const correctLogin = '<?= htmlspecialchars($_FIND_ID['login']) ?>';
                if (loginValue !== correctLogin) {
                    Swal.showValidationMessage('Логин не совпадает!');
                    return false;
                }
                return loginValue;
            }
        }).then((result) => {
            if (result.isConfirmed) {
                button.disabled = true;

                $.post('api/deactivate_account', {
                        id: <?= (int) $_FIND_ID['id']  ?>
                    })
                    .then((data) => {
                        if (data === 'ok') {
                            Swal.fire({
                                title: 'Аккаунт деактивирован',
                                text: 'Ваш аккаунт был успешно деактивирован. Вы будете перенаправлены на страницу авторизации',
                                icon: 'success',
                                confirmButtonText: 'Понятно',
                                customClass: {
                                    confirmButton: 'btn btn-primary'
                                }
                            }).then(() => {
                                window.location.href = '/logout';
                            });
                        } else {
                            Swal.fire({
                                title: 'Ошибка',
                                text: data,
                                icon: 'error',
                                confirmButtonText: 'Понятно',
                                customClass: {
                                    confirmButton: 'btn btn-danger'
                                }
                            });
                            button.disabled = false;
                        }
                    })
                    .catch(() => {
                        Swal.fire({
                            title: 'Ошибка',
                            text: 'Произошла техническая ошибка, обратитесь к разработчикам',
                            icon: 'error',
                            confirmButtonText: 'Понятно',
                            customClass: {
                                confirmButton: 'btn btn-danger'
                            }
                        });
                        button.disabled = false;
                    });
            }
        });
    }

    function checkLoginInput() {
        const loginInput = document.getElementById('loginInput');
        const confirmButton = document.querySelector('.swal2-confirm');
        const correctLogin = '<?= htmlspecialchars($_FIND_ID['login']) ?>';

        if (loginInput && confirmButton) {
            if (loginInput.value === correctLogin) {
                confirmButton.disabled = false;
                confirmButton.style.opacity = '1';
            } else {
                confirmButton.disabled = true;
                confirmButton.style.opacity = '0.5';
            }
        }
    }

    $(document).ready(() => updateSettingsTable());
</script>
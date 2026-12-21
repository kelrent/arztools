<div class="card mb-5 mb-xl-10" id="kt_profile_details_view">
    <div class="card-header">
        <div class="card-title">
            <h3 class="fw-bold">Код авторизации</h3>
        </div>
    </div>
    <div class="card-body p-3 p-lg-5">
        <div
            class="alert alert-dismissible bg-light-primary border border-3 border-dashed border-primary d-flex flex-column align-items-center py-6 px-3 px-lg-6 mb-0">
            <i class="ki-duotone ki-key text-primary mb-4" style="font-size: 6rem;">
                <span class="path1"></span>
                <span class="path2"></span>
            </i>

            <h1 class="fw-bold mb-4 w-100 text-center">Авторизация в Arizona Tools</h1>

            <p class="text-center mb-5 text-break px-2 px-md-5">
                Используйте данный ключ для авторизации в скрипте Arizona Tools.<br />
                Никому <strong class="text-primary fw-bold">не передавайте и не показывайте данный ключ</strong>, но
                помните, что его можно обновить.<br />
                При обновлении ключа все активные сессии ваших игровых аккаунтов будут завершены.
            </p>

            <div class="row justify-content-center mb-4 w-100 px-3">
                <div class="col-12 col-sm-8 col-md-6">
                    <div class="input-group">
                        <span class="input-group-text cursor-pointer" id="code_hide" style="min-width: 44px;">
                            <i class="bi bi-eye-slash fs-4"></i>
                            <i class="bi bi-eye fs-4 d-none"></i>
                        </span>

                        <input type="password" id="code_input" class="form-control text-center" maxlength="20"
                            value="<?= $_FIND_ID["token"] ?>" <?= $_USER['is_staff'] ? '' : 'readonly' ?>
                            autocomplete="off" />

                        <span class="input-group-text cursor-pointer" id="code_regen" style="min-width: 44px;">
                            <i class="ki-solid ki-arrows-circle fs-4"></i>
                        </span>
                    </div>
                </div>
            </div>

            <div class="d-flex flex-wrap justify-content-center gap-3 w-100 px-3">
                <button id="code_button" data-clipboard-target="#code_input"
                    class="btn btn-primary px-4">Скопировать</button>

                <?php if ($_USER['is_staff']): ?>
                    <a id="code_edit"
                        class="btn btn-icon btn-outline btn-outline-dashed btn-outline-primary btn-active-light-primary">
                        <i class="ki-solid ki-pencil fs-4 text-primary"></i>
                    </a>
                <?php endif; ?>
            </div>
        </div>
    </div>
</div>

<script>
    (function () {
        window.getCode = () => {
            $.post('/api/get_code', {
                user: <?= $_FIND_ID['id'] ?>
            })
                .then((data) => {
                    const codeInput = $("#code_input");
                    if (data.length == 20) {
                        codeInput.val(data);
                        return;
                    }
                    codeInput.val('Ошибка при получении кода');
                    console.log(`Ошибка при получении кода! Ответ от сервера: ${data}`);
                })
                .catch((data) => {
                    Swal.fire({
                        text: `При обращении к API получения ключа произошла ошибка, обратитесь в техническую поддержку`,
                        icon: "danger",
                        buttonsStyling: false,
                        confirmButtonText: "Ну и ну..",
                        customClass: {
                            confirmButton: "btn btn-primary"
                        }
                    });
                    console.log(`Ошибка при получении кода! Ответ от сервера: ${data}`);
                });
        };
    })();
</script>

<script>
    var button = document.querySelector('#code_button');
    var input = document.querySelector('#code_input');
    var clipboard = new ClipboardJS(button, {
        target: input,
        text: function () {
            return input.value;
        }
    });
    clipboard.on('success', function (e) {
        input.classList.add('bg-success', 'text-inverse-success');
        setTimeout(function () {
            input.classList.remove('bg-success', 'text-inverse-success');
        }, 1000);
        e.clearSelection();
    });
</script>

<script>
    (function () {
        const togglePassword = document.querySelector('#code_hide');
        const password = document.querySelector('#code_input');
        togglePassword.addEventListener('click', () => {
            const type = password.getAttribute('type') === 'password' ? 'text' : 'password';
            password.setAttribute('type', type);

            const eyeIcons = togglePassword.querySelectorAll('.bi-eye, .bi-eye-slash');
            eyeIcons.forEach(icon => {
                icon.classList.toggle('d-none');
            });
        });
        <?php if ($_USER['is_staff']): ?>
            const button_edit = document.querySelector('#code_edit');
            button_edit.addEventListener('click', () => {
                $.post('/api/custom_code', {
                    user: "<?= $_FIND_ID['id'] ?>",
                    code: password.value
                })
                    .then((data) => {
                        if (data === 'ok') {
                            Swal.fire({
                                text: "Вы изменили ключ пользователю на: " + password.value,
                                icon: "success",
                                buttonsStyling: false,
                                confirmButtonText: "Супер!",
                                customClass: {
                                    confirmButton: "btn btn-primary"
                                }
                            });
                        } else {
                            Swal.fire({
                                text: data,
                                icon: "warning",
                                buttonsStyling: false,
                                confirmButtonText: "Понятно",
                                customClass: {
                                    confirmButton: "btn btn-primary"
                                }
                            });
                            console.log(`Ошибка при изменении кода! Ответ от сервера: ${data}`);
                        }
                    })
                    .catch((data) => {
                        Swal.fire({
                            text: `При обращении к API изменения ключа произошла ошибка, обратитесь в техническую поддержку`,
                            icon: "danger",
                            buttonsStyling: false,
                            confirmButtonText: "Ну и ну..",
                            customClass: {
                                confirmButton: "btn btn-primary"
                            }
                        });
                        console.log(`Ошибка при обновлении кода! Ответ от сервера: ${data}`);
                    });
            });
        <?php endif; ?>
    })();
</script>

<script>
    $("#code_regen").on("click", function () {
        <?php if (!$_USER['is_staff']): ?>
            <?php if ($_GET['id'] != $_USER['id']): ?>
                Swal.fire({
                    text: `Менять ключи можно только самому себе`,
                    icon: "warning",
                    buttonsStyling: false,
                    confirmButtonText: "Ну и ладно..",
                    customClass: {
                        confirmButton: "btn btn-primary"
                    }
                });
                return;
            <?php endif; ?>
        <?php endif; ?>

        Swal.fire({
            text: "Вы уверены, что хотите обновить ключ? Это завершит все активные игровые сессии",
            icon: 'warning',
            buttonsStyling: false,
            showCancelButton: true,
            confirmButtonText: 'Обновить',
            cancelButtonText: 'Отмена',
            customClass: {
                confirmButton: "btn btn-outline btn-outline-dashed btn-outline-danger btn-active-light-danger",
                cancelButton: "btn btn-outline btn-outline-dashed btn-outline-secondary btn-active-light-secondary"
            }
        }).then((result) => {
            if (result.isConfirmed) {
                $.post('/api/code_update')
                    .then((data) => {
                        if (data === 'ok') {
                            Swal.fire({
                                text: "Секретный код был успешно обновлён, а все игровые аккаунты были отвязаны",
                                icon: "success",
                                buttonsStyling: false,
                                confirmButtonText: "Супер!",
                                customClass: {
                                    confirmButton: "btn btn-primary"
                                }
                            });
                            getCode();
                        } else {
                            Swal.fire({
                                text: data,
                                icon: "warning",
                                buttonsStyling: false,
                                confirmButtonText: "Понятно",
                                customClass: {
                                    confirmButton: "btn btn-primary"
                                }
                            });
                            console.log(`Ошибка при обновлении кода! Ответ от сервера: ${data}`);
                        }
                    })
                    .catch((data) => {
                        Swal.fire({
                            text: `При обращении к API обновления ключа произошла ошибка, обратитесь в техническую поддержку`,
                            icon: "danger",
                            buttonsStyling: false,
                            confirmButtonText: "Ну и ну..",
                            customClass: {
                                confirmButton: "btn btn-primary"
                            }
                        });
                        console.log(`Ошибка при обновлении кода! Ответ от сервера: ${data}`);
                    });
            }
        });

        return false;
    });
</script>
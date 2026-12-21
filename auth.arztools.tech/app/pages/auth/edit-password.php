<?php
if (isset($_USER_ID['password'], $_USER_ID['login'])) arz_redirect('/profile', true);
?>

<div class="d-flex justify-content-between flex-column-fluid flex-column w-100 mw-450px">
    <div class="d-flex flex-stack py-2">
        <div class="me-2"></div>
    </div>
    <div class="py-20 d-flex flex-stack">
        <form class="form w-100" novalidate="novalidate" id="kt_new_password_form" data-kt-redirect-url="/login"
            action="#">
            <div class="text-start mb-10">
                <h1 class="text-white mb-3 fs-3x" data-kt-translate="new-password-title">Новые данные</h1>
                <div class="text-gray-400 fw-semibold fs-6" data-kt-translate="new-password-desc">Кажется, у вас не
                    установлен логин/пароль, давайте это исправим:</div>
            </div>

            <div class="col-xl mb-7">
                <label class="form-label fw-bolder text-white fs-6">Логин</label>
                <input class="form-control bg-transparent" type="text" value="<?= $_USER_ID['login'] ?? '' ?>"
                    placeholder="<?= $_USER_ID['login'] ?? 'Conor' ?>" name="login" autocomplete="off"
                    data-kt-translate="new-password-input-login" <?= $_USER_ID['login'] ? 'readonly' : '' ?> />
            </div>

            <div class="row fv-row" data-kt-password-meter="true">
                <div class="col-xl">
                    <div class="mb-1">
                        <label class="form-label fw-bolder text-white fs-6">Пароль</label>
                        <div class="position-relative mb-3">
                            <input class="form-control bg-transparent" type="password" placeholder="Новый пароль"
                                name="password" autocomplete="off" data-kt-translate="new-password-input-password" />
                            <span class="btn btn-sm btn-icon position-absolute translate-middle top-50 end-0 me-n2"
                                data-kt-password-meter-control="visibility">
                                <i class="bi bi-eye-slash fs-2"></i>
                                <i class="bi bi-eye fs-2 d-none"></i>
                            </span>
                        </div>
                    </div>
                </div>

                <div class="d-flex align-items-center mb-3" data-kt-password-meter-control="highlight">
                    <div class="flex-grow-1 bg-secondary bg-active-success rounded h-5px me-2"></div>
                    <div class="flex-grow-1 bg-secondary bg-active-success rounded h-5px me-2"></div>
                    <div class="flex-grow-1 bg-secondary bg-active-success rounded h-5px me-2"></div>
                    <div class="flex-grow-1 bg-secondary bg-active-success rounded h-5px"></div>
                </div>
                <div class="text-muted mb-10" data-kt-translate="new-password-hint">Используйте 8 или более символов,
                    сочетая буквы и цифры.</div>
            </div>

            <div class="d-grid">
                <button id="kt_new_password_submit" class="btn btn-primary" data-kt-translate="new-password-submit">
                    <span class="indicator-label">Подтвердить</span>
                    <span class="indicator-progress">Ожидайте...
                        <span class="spinner-border spinner-border-sm align-middle ms-2"></span></span>
                </button>

                <div class="d-grid text-center py-5">
                    <a href="/logout">Выйти</a>
                </div>
            </div>
        </form>
    </div>
    <div class="m-0">
        <a href="https://arztools.tech/links/ds">Техническая поддержка</a>
    </div>
</div>

<script>
    "use strict";

    var KTAuthNewPassword = (function () {
        var t, e, r, o, n = function () {
            return o.getScore() > 25;
        };
        return {
            init: function () {
                (t = document.querySelector("#kt_new_password_form")),
                    (e = document.querySelector("#kt_new_password_submit")),
                    (o = KTPasswordMeter.getInstance(t.querySelector('[data-kt-password-meter="true"]'))),
                    (r = FormValidation.formValidation(t, {
                        fields: {
                            password: {
                                validators: {
                                    notEmpty: { message: "Поле не должно быть пустым" },
                                    callback: {
                                        message: "Проверьте правильность введенного пароля",
                                        callback: function (t) {
                                            if (t.value.length > 0) return n();
                                        },
                                    },
                                },
                            },
                            "confirm-password": {
                                validators: {
                                    notEmpty: { message: "Подтверждение обязательно для заполнения" },
                                    identical: {
                                        compare: function () {
                                            return t.querySelector('[name="password"]').value;
                                        },
                                        message: "Пароли не совпадают",
                                    },
                                },
                            },
                        },
                        plugins: { trigger: new FormValidation.plugins.Trigger({ event: { password: false } }), bootstrap: new FormValidation.plugins.Bootstrap5({ rowSelector: ".fv-row", eleInvalidClass: "", eleValidClass: "" }) },
                    }));
                t.querySelector('input[name="password"]').addEventListener("input", function () {
                    this.value.length > 0 && r.updateFieldStatus("password", "NotValidated");
                });
                e.addEventListener("click", function (o) {
                    o.preventDefault();
                    r.revalidateField("password");
                    r.validate().then(function (r) {
                        if ("Valid" == r) {
                            e.setAttribute("data-kt-indicator", "on");
                            e.disabled = true;

                            const formData = new FormData(t);
                            axios
                                .post("/api/edit-password", $(".form").serialize())
                                .then(function (response) {
                                    if (response.data === 'ok') {
                                        e.removeAttribute("data-kt-indicator");
                                        e.disabled = false;
                                        location.href = '/login';
                                    } else {
                                        e.removeAttribute("data-kt-indicator");
                                        e.disabled = false;
                                        Swal.fire({
                                            text: response.data,
                                            icon: "error",
                                            buttonsStyling: false,
                                            confirmButtonText: "Понятно",
                                            customClass: { confirmButton: "btn btn-primary" },
                                        });
                                    }
                                })
                                .catch(function (error) {
                                    e.removeAttribute("data-kt-indicator");
                                    e.disabled = false;
                                    Swal.fire({
                                        text: "Возникла ошибка при обращении к API, обратитесь в Техническую Поддержку.",
                                        icon: "error",
                                        buttonsStyling: false,
                                        confirmButtonText: "Хорошо",
                                        customClass: { confirmButton: "btn btn-primary" },
                                    });
                                });
                        } else {
                            Swal.fire({
                                text: "Пароль не соответствует требованиям, попробуйте еще раз.",
                                icon: "error",
                                buttonsStyling: false,
                                confirmButtonText: "Хорошо",
                                customClass: { confirmButton: "btn btn-primary" },
                            });
                        }
                    });
                });
            },
        };
    })();

    KTUtil.onDOMContentLoaded(function () {
        KTAuthNewPassword.init();
    });
</script>
"use strict";

var KTAuthNewPassword = (function () {
    var t, e, r, o, n = function () {
        return o.getScore() > 50;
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
                                message: "Пожалуйста, введите ",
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
                            .post("/api/edit-password", {
                                first_password: 123,
                                second_password: 123
                            })
                            .then(function (response) {
                                if (response.data === 'ok') {
                                    e.removeAttribute("data-kt-indicator");
                                    e.disabled = false;
                                    Swal.fire({
                                        text: "Вы успешно изменили свой пароль!",
                                        icon: "success",
                                        buttonsStyling: false,
                                        confirmButtonText: "Понятно!",
                                        customClass: { confirmButton: "btn btn-primary" },
                                    }).then(function (result) {
                                        if (result.isConfirmed) {
                                            t.querySelector('[name="password"]').value = "";
                                            t.querySelector('[name="confirm-password"]').value = "";
                                            o.reset();
                                            var redirectUrl = t.getAttribute("data-kt-redirect-url");
                                            if (redirectUrl) {
                                                location.href = redirectUrl;
                                            }
                                        }
                                    });
                                } else {
                                    e.removeAttribute("data-kt-indicator");
                                    e.disabled = false;
                                    Swal.fire({
                                        text: `При смене пароля произошла ошибка!\n${response.data}`,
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
                            text: "Не удалось пройти проверку на валидность паролей, попробуйте еще раз.",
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

"use strict";

var KTSigninGeneral = (function () {
    var t, e, r;

    return {
        init: function () {
            t = document.querySelector("#kt_sign_in_form");
            e = document.querySelector("#kt_sign_in_submit");
            r = FormValidation.formValidation(t, {
                fields: {
                    login: {
                        validators: {
                            regexp: {
                                regexp: /^[a-zA-Z0-9]{3,20}$/,
                                message: "Логин не соответствует требованиям: используйте английские буквы и/или цифры, длина от 3 до 15 символов."
                            },
                            notEmpty: {
                                message: "Логин является обязательным"
                            }
                        }
                    },
                    password: {
                        validators: {
                            notEmpty: {
                                message: "Пароль является обязательным"
                            }
                        }
                    },
                },
                plugins: {
                    trigger: new FormValidation.plugins.Trigger(),
                    bootstrap: new FormValidation.plugins.Bootstrap5({
                        rowSelector: ".fv-row",
                        eleInvalidClass: "",
                        eleValidClass: ""
                    })
                },
            });

            e.addEventListener("click", function (event) {
                event.preventDefault();
                r.validate().then(function (status) {
                    if (status === "Valid") {
                        e.setAttribute("data-kt-indicator", "on");
                        e.disabled = true;

                        // Отправляем данные на сервер используя Axios
                        axios
                            .post('/api/login', new FormData(t))
                            .then(function (response) {
                                if (response.data === 'ok') {
                                    Swal.fire({
                                        text: "Успешная авторизация!",
                                        icon: "success",
                                        buttonsStyling: false,
                                        confirmButtonText: "Хорошо",
                                        customClass: {
                                            confirmButton: "btn btn-primary"
                                        }
                                    });

                                    setTimeout(function () {
                                        var redirectUrl = '/profile';
                                        location.href = redirectUrl;
                                    }, 1500);
                                } else {
                                    Swal.fire({
                                        text: "Произошла ошибка при авторизации\n" + response.data,
                                        icon: "warning",
                                        buttonsStyling: false,
                                        confirmButtonText: "Хорошо",
                                        customClass: {
                                            confirmButton: "btn btn-primary"
                                        }
                                    });
                                }
                            })
                            .catch(function (error) {
                                Swal.fire({
                                    text: "При валидации данных возникла ошибка, обратитесь в поддержку.",
                                    icon: "error",
                                    buttonsStyling: false,
                                    confirmButtonText: "Хорошо",
                                    customClass: {
                                        confirmButton: "btn btn-primary"
                                    }
                                });
                            })
                            .then(function () {
                                e.removeAttribute("data-kt-indicator");
                                e.disabled = false;
                            });
                    } else {
                        Swal.fire({
                            text: "При проверке данных произошла ошибка, пожалуйста, проверьте правильность введённых данных.",
                            icon: "error",
                            buttonsStyling: false,
                            confirmButtonText: "Хорошо",
                            customClass: {
                                confirmButton: "btn btn-primary"
                            }
                        });
                    }
                });
            });
        },
    };
})();

KTUtil.onDOMContentLoaded(function () {
    KTSigninGeneral.init();
});
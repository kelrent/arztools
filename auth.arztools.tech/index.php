<?php
session_start();

if (!isset($_COOKIE["jwt"]) || mb_strlen($_COOKIE["jwt"]) < 1) {
    header("Location: /login/");
} else {
    header("Location: /profile/");
}

exit();
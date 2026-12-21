<?php
if (!isRequestFromLocalhost()) {
    sendResponse(false, 1, "Доступ запрещён");
}

sendResponse(true, 0, "Debug", []);
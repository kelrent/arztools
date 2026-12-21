<?php
const PC_PATH = "https://storage.arztools.tech/tools/installers/pc/ArizonaToolsLauncher.exe";
const MOBILE_PATH = "https://storage.arztools.tech/tools/installers/mobile/ArizonaToolsMobile.apk";

function logDownload(string $target): bool {
	if (!empty($_SERVER["HTTP_CLIENT_IP"])) {
		$userIp = $_SERVER["HTTP_CLIENT_IP"];
	} elseif (!empty($_SERVER["HTTP_X_FORWARDED_FOR"])) {
		$userIp = $_SERVER["HTTP_X_FORWARDED_FOR"];
	} else {
		$userIp = $_SERVER["REMOTE_ADDR"];
	}

    R::selectDatabase("arizona_tools");
	$downloadLog = R::dispense("downloads");
	$downloadLog->target = $target;
	$downloadLog->ip = $userIp;
	!!R::store($downloadLog);
	exit;
}

if (count($_GET) <= 0 || isset($_GET["arizona"])) {
	if (isset($_GET["mobile"])) {
		if (isset($_GET["archive"])) {
			header("Location: https://api.arztools.tech/tools_files?p=arizona_mobile");
			logDownload("arizona_mobile_zip");
		} else if (isset($_GET["luac"])) {
			header("Location: https://pc.az-ins.com/resource/scripts/tools/arizona_mobile/arztools.luac");
			logDownload("arizona_mobile_luac");
		} else {
			header("Location: " . MOBILE_PATH);
			logDownload("arizona_mobile");
		}
	} else if (isset($_GET["archive"])) {
		header("Location: https://api.arztools.tech/tools_files?p=arizona");
		logDownload("arizona_zip");
	} else if (isset($_GET["luac"])) {
		header("Location: https://pc.az-ins.com/resource/scripts/tools/arizona/arztools.luac");
		logDownload("arizona_luac");
	} else {
		header("Location: " . PC_PATH);
		logDownload("arizona_exe");
	}
} elseif (isset($_GET["rodina"])) {
	if (isset($_GET["mobile"])) {
		// Такого у нас ещё нет
	} else if (isset($_GET["archive"])) {
		header("Location: https://api.arztools.tech/tools_files?p=rodina");
		logDownload("rodina_zip");
	} else if (isset($_GET["luac"])) {
		header("Location: https://pc.az-ins.com/resource/scripts/tools/rodina/arztools.luac");
		logDownload("rodina_luac");
	} else {
		header("Location: " . PC_PATH);
		logDownload("rodina_exe");
	}
} elseif (isset($_GET["five"])) {
	header("Location: " . PC_PATH);
	logDownload("five_exe");
}

require "/var/www/www-root/data/api.arztools.tech/routes/errors/not_found.php";
not_found_handler();
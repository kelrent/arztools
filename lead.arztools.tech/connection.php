<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
ini_set('max_execution_time', 300);

error_reporting(E_ALL);

try {
	require_once("config.php");

	$DB = new PDO(
		"mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
		DB_USER,
		DB_PASS,
		[
			PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
			PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
			PDO::ATTR_EMULATE_PREPARES => false
		]
	);
} catch (PDOException $e) {
	echo "Критическая ошибка, попробуйте перезагрузить страницу или сообщите разработчикам!";
	// echo $e->getMessage();
	die();
}

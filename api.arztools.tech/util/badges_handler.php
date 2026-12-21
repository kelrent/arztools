<?php
global $project;
global $userinfo;

$DATE = date("d-m");

// Выдача значка мобайл-пользователя
if (isMobile()) {
	$badge_action = giveToolsBadge($userinfo, 24);
	if ($badge_action === BadgeAction::OK) {
		return [
			"icon" => "PHONE",
			"title" => "Мобильный привет!",
			"text" => "Вы зашли в игру с мобильной версии Arizona Tools, и за это мы дарим Вам уникальный значок!"
		];
	}
}

// Выдача значка первооткрывателя нового сервера
// if ($server_id == 32 && time() < strtotime("25.08.2025 18:00")) {
// 	$badge_action = giveToolsBadge($userinfo, 17);
// 	if ($badge_action === BadgeAction::OK) {
// 		$sname = "Space";
// 		return [
//             "icon" => "HOUSE",
//             "title" => "Первооткрыватель",
//             "text" => implode("\n", [
// 				"- Что словил на открытии?",
// 				"- Админку!",
// 				" ",
// 				"Не каждый день на Аризоне открывают новый сервер. И уж точно не каждый может принять участие в его открытии в роли администратора. Но вы — исключение, ведь именно вам удалось это сделать. Поздравляем и желаем вам успешного открытия сервера {$sname}! Коллекционный значок первооткрывателя нового сервера уже красуется в вашем профиле"
// 			])
//         ];
// 	}
// }

// Выдача значка на Хэллоуин
if ($DATE == "30-10" || $DATE == "31-10") {
	$badge_action = giveToolsBadge($userinfo, 20);
	if ($badge_action === BadgeAction::OK) {
		return [
			"icon" => "GHOST",
			"title" => "Happy Halloween!",
			"text" => "Репорт или жизнь?! Выбирайте сами! Праздничный значок уже у вас в профиле"
		];
	}
}

// Выдача значка дня рождения Arizona RP
if ($DATE == "23-08" && $game === "Arizona RP") {
	$badge_action = giveToolsBadge($userinfo, 13);
	if ($badge_action === BadgeAction::OK) {
		return [
			"icon" => "CAKE_CANDLES",
			"title" => "Arizona RP - 11 лет",
			"text" => "Празднуем день рождения любимого проекта вместе! Коллекционный значок уже у вас в профиле!"
		];
	}
}

// Выдача значка дня рождения Rodina RP
if ($DATE == "17-09" && $game === "Rodina RP") {
	$badge_action = giveToolsBadge($userinfo, 28);
	if ($badge_action === BadgeAction::OK) {
		return [
			"icon" => "CAKE_CANDLES",
			"title" => "Rodina RP - 8 лет",
			"text" => "Праздунем день рождения любимого проекта вместе! Праздничный значок уже у вас в профиле"
		];
	}
}

// Выдача значка дня рождения Arizona Tools
if ($DATE == "27-09") {
	$badge_action = giveToolsBadge($userinfo, 9);
	if ($badge_action === BadgeAction::OK) {
		return [
			"icon" => "GIFT",
			"title" => "Arizona Tools | Нам 3 года!",
			"text" => "Сегодня наш проект празднует свою третью годовщину. Спасибо за ваше доверие, дальше - больше! Праздничный значок уже у вас в профиле"
		];
	}
}

return null;

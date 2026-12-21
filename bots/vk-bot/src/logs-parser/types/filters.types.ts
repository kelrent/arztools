export type TypeFilters =
  | 'abizlock' // ... Открытие/закрытие бизнеса
  | 'accepttrade' // ... [A] Снятие ограничения торговли (/accepttrade)
  | 'aclear' // ... Удаление из розыска игрока
  | 'acmail' // ... [A] Изменение E-Mail администратором (Заявки)
  | 'addhouse' // ... Добавление домов
  | 'addvip' // ... Активация ADD VIP
  | 'admin' // Действия администрации
  | 'admin_capture_freeze' // ... [A] Сброс заморозок банды (/clearmoroz)
  | 'admin_clear_place' // ... [A] Очистка паркоместа админом
  | 'admin_pension_give' // ... [A] Отправка администратора на пенсию
  | 'admin_salary' // Операции с админ-зарплатой
  | 'admin_salary_add' // ... Получение админ-зарплаты
  | 'admin_salary_remove' // ... Трата админ-зарплаты
  | 'admrep' // ... Понижение репутации
  | 'admtrunk' // ... [A] Действия админа с багажником транспорта
  | 'afund_donat_item' // Пожертвования предметов в фонд
  | 'afund_donat_money' // Пожертвования денег в фонд
  | 'agl' // ... [A] Выдача пакета лицензий (/agl)
  | 'air_market' // Авиабазар
  | 'air_market_buy' // ... Покупка транспорта (Авиабазар)
  | 'air_market_put_it_up_for_sale' // ... Выставление на продажу (Авиабазар)
  | 'air_market_return_vehicle' // ... Возврат транспорта (Авиабазар)
  | 'alock' // ... Открытие/закрытие транспорта
  | 'analytics' // Аналитика
  | 'animals' // Животные
  | 'anti_warn' // Операции с анти-варн талонами
  | 'anti_warn_add' // ... Получение анти-варн талонов
  | 'anti_warn_remove' // ... Трата анти-варн талонов
  | 'antibot_function_check' // Метка ракбота
  | 'antibot_function_kick' // RakBot
  | 'antibot_give_ban' // Блокировка ракбота
  | 'anticheat' // ... Действия античита
  | 'ao_chat' // ... Общий чат
  | 'ap_clear_chat' // ... Очистить чат
  | 'ap_fill_atm_all' // ... Пополнить все банкоматы
  | 'ap_fill_business_all' // ... Пополнить продукты во всех бизнесах
  | 'ap_fill_cars' // ... Заправить машины(у)
  | 'ap_full_fraction_mats' // ... Пополнить склад организации
  | 'ap_google_auth' // ... Включить/выключить защиту по Google Authenticator
  | 'ap_iyoutuber' // ... Включить/выключить режим iYouTuber
  | 'ap_payday' // ... Выполнить PayDay
  | 'ap_save_accounts' // ... Сохранить все аккаунты
  | 'ap_spawn_cars' // ... Заспавнить весь транспорт
  | 'ap_telegram_protect' // ... Включить/выключить защиту по Telegram
  | 'ap_uninvite_leader' // ... Снять лидера
  | 'ap_vk_security' // ... Включить/выключить защиту по VK
  | 'apanel' // Действия /apanel
  | 'apunish' // ... [A] Освобождение из ТСР (/apunish)
  | 'archive_vip' // ... Архив VIP
  | 'arz_stable_coin' // Операции с Arizona Stable Coin (ASC)
  | 'arz_stable_coin_add' // ... Получение ASC
  | 'arz_stable_coin_give' // ... Передача ASC
  | 'arz_stable_coin_remove' // ... Трата ASC
  | 'asellsklad' // ... [A] Продажа складского помещения (/asellsklad)
  | 'atrunk' // ... Открытие/закрытие багажника
  | 'attach' // Аттач аксессуаров
  | 'attached' // ... Аттач аксессуаров
  | 'auction' // Аукционы
  | 'auction_bet' // ... Сделал ставку
  | 'auction_biz_bet' // Аукцион бизнесов
  | 'auction_famapart_bet' // Аукцион семейных квартир
  | 'auction_finish' // ... Финиш аукциона
  | 'auction_house_bet' // Аукцион домов
  | 'auction_start' // ... Начало аукциона
  | 'autosalon_vc_buy_car' // ... Покупка автомобиля VC
  | 'autosalon_vc_return_car' // ... Возврат автомобиля с продажи (Онлайн игроки)
  | 'autosalon_vc_sell_car' // ... Продажа авто автосалону
  | 'bail' // ... [A] Выпуск из КПЗ
  | 'ban' // ... Бан
  | 'banip' // ... Бан по ip
  | 'banipoff' // ... Бан ip адреса
  | 'bank' // Банковские операции
  | 'bank_add' // ... Получение денег на банк
  | 'bank_admin' // ... Выдача на банк
  | 'bank_give' // ... Передача денег на банке
  | 'bank_remove' // ... Трата денег с банка
  | 'banmp' // ... Выдача блокировки МП
  | 'banmp_category' // Блокировки МП
  | 'battle_drugden_wons' // Победа в битве за притон
  | 'battle_oilrigs_wons' // Победа в битве за нефтевышки
  | 'battlepass' // Боевой пропуск
  | 'battlepass_buy_basic_pass' // ... Покупка BattlePass Basic
  | 'battlepass_buy_gold_pass' // ... Покупка BattlePass Gold
  | 'battlepass_complete_mission' // ... Выполнение миссии BattlePass
  | 'battlepass_give_mission' // ... Новая миссия BattlePass
  | 'battlepass_give_progress' // ... Получение прогресса BattlePass
  | 'battlepass_larec' // ... Выигрыш билета BattlePass из ларца
  | 'battlepass_new' // Новый BattlePass
  | 'battlepass_prize_bad_1' // ... Попытка забрать приз BattlePass без нужного уровня
  | 'battlepass_sell_prize_az' // ... Продажа приза BattlePass
  | 'battlepass_skip_mission_az' // ... Пропуск миссии BattlePass (AZ)
  | 'battlepass_skip_mission_free' // Пропуск миссии BattlePass (бесплатно)
  | 'battlepass_take_prize' // ... Забор приза BattlePass
  | 'bitcoin' // Операции с BTC
  | 'bitcoin_add' // ... Получение BTC
  | 'bitcoin_give' // ... Передача BTC
  | 'bitcoin_remove' // ... Трата BTC
  | 'biz_rentcar' // Бизнес аренды авто (не паркоместа)
  | 'biz_stand_item_add' // ... Выставление предмета на стенд
  | 'biz_stand_item_buy' // ... Покупка предмета со стенда
  | 'biz_stand_item_remove' // ... Удаление предмета со стенда
  | 'biz_stand_items' // Стенды в бизнесах
  | 'biz_war' // ... Начало захвата бизнеса
  | 'blackjack' // BlackJack
  | 'blackjack_lose' // ... Проигрыш BlackJack
  | 'blackjack_lose_leave' // ... Проигрыш в BlackJack
  | 'blackjack_money_take' // ... Забор ставки BlackJack
  | 'blackjack_win' // ... Выигрыш BlackJack
  | 'boat_market' // Лодочный базар
  | 'boat_market_buy' // ... Покупка транспорта (Лодочный базар)
  | 'boat_market_put_it_up_for_sale' // ... Выставление на продажу (Лодочный базар)
  | 'boat_market_return_vehicle' // ... Возврат транспорта (Лодочный базар)
  | 'bones_add_player' // ... Добавлен за стол в костях
  | 'bones_chat' // ... Логи чата в костях
  | 'bones_new' // Новые кости
  | 'bones_place_bet' // ... Вступил в игру
  | 'bones_place_bet_accept' // ... Подтвердил ставку
  | 'bones_remove_player' // ... Вышел из игры
  | 'bookmaker' // Букмекерская контора
  | 'bookmaker_bet' // Сделал ставку
  | 'bookmaker_close_bet' // ... Закрытие ставки БК
  | 'bp_awards' // Получение награды за уровень батлпасса
  | 'bp_awards_day' // Награда за задание дня в батлпассе
  | 'bp_buy_coins' // ... Покупка бп монет за AZ
  | 'bp_buy_free' // ... Бесплатное получение статуса
  | 'bp_buy_status' // ... Покупка батлпасса
  | 'bp_change_info_main' // ... Изменение параметров в BattlePass (основная информация)
  | 'bp_give_az' // ... Получение AZ за бп
  | 'bp_give_coins' // ... Получение монет бп
  | 'bp_give_exp' // ... Получение опыта бп
  | 'bp_give_larec' // ... Получение ларца за бп
  | 'bp_give_level' // ... Получение уровня бп
  | 'bp_give_mission_day_progress' // Выполнение прогресса ежедневного задания батлпасса
  | 'bp_give_money' // ... Получение денег за бп
  | 'bp_give_pass' // ... Получение пропуска бп
  | 'bp_mission_awards' // ... Награды
  | 'bp_mission_day_final' // Выполнил ежедневное задание в батлпассе
  | 'bp_mission_progress' // Прогресс задания в батлпассе
  | 'bp_mission_progress_final' // Завершил задание батлпасса
  | 'bp_remove_limit' // Снял лимит на задания в батлпассе
  | 'bp_roll_open' // ... Открытие рулетки бп
  | 'bp_roll_prize' // ... Получение предмета из рулетки бп
  | 'bp_roll_sell' // ... Продал предмет из рулетки бп
  | 'buy_guard' // ... Покупка/Продажа охранника между игроками
  | 'buy_videocard' // Покупка видеокарт (Ловля)
  | 'buybiz' // ... Покупка бизнеса
  | 'buybiz_donate' // ... Покупка бизнеса (donate)
  | 'buycar' // ... Покупка транспорта
  | 'buyhouse' // ... Покупка дома
  | 'buyhouse_donate' // ... Покупка дома за донат
  | 'buyplot' // ... Покупка садового участка
  | 'buyplot_donate' // ... Покупка садового участка за донат
  | 'cancel_rent_place' // ... Отмена аренды транспорта на паркоместе
  | 'captcha' // Капча
  | 'captcha_finish' // ... Завершение капчи
  | 'captcha_start' // ... Показ капчи
  | 'capture_freeze' // Заморозка сражений (Банды)
  | 'capture_plan' // Планирование сражений банд
  | 'car_payment_tax' // Оплата налога на транспорт
  | 'car_rental_place' // Операции с паркоместом для аренды
  | 'car_transfer_to_fam' // Перевод личного авто в семейное
  | 'car_unbuild' // Разборка авто (на СТО)
  | 'carcreate' // ... Создание транспорта
  | 'cardestroy' // ... Скрытие транспорта
  | 'carfam_transfer_to_private' // Перевод семейного авто в личное
  | 'carmarket' // ... Автобазар
  | 'carmove' // ... Приоритет транспорта
  | 'carnumber_market_buy' // ... Покупка Автономера (Рынок симкарт/автономеров)
  | 'carnumber_market_create' // ... Установка автономера на рынке симкарт/автономеров
  | 'carpark' // ... Парковка транспорта
  | 'cas_auc_bet' // ... Ставка на аукцион в казино
  | 'cas_auc_start' // ... Создание аукциона в казино
  | 'cases' // Кейсы
  | 'cases_give_prize' // ... Получение приза из кейса
  | 'cases_give_shards' // ... Получение осколков в кейсах
  | 'casino_auctions' // Аукционы в казино
  | 'casino_craps' // ... Включить/выключить игру в кости
  | 'center_ghetto' // Центр гетто
  | 'center_ghetto_drop_item' // ... Потеря предметов
  | 'center_ghetto_pickup_item' // ... Подбор предметов игрока
  | 'change_player_spawn' // Спавн при входе
  | 'changecar' // ... Обмен транспортом
  | 'changed_achiev_skill' // ... Изменения навыков
  | 'changed_progress' // Изменения достижений/навыков
  | 'changed_rewards' // ... Изменения достижений
  | 'chat' // Чаты
  | 'chat_gov' // ... Чат /gov
  | 'check' // ... [A] Просмотр статистики (/check)
  | 'chips' // 🍒 Взаимодействие с фишками
  | 'chips_add' // Получение фишек
  | 'chips_give' // ... 🤝🍒 Передача фишек
  | 'chips_remove' // Трата фишек
  | 'cinema_cancel' // ... Отмена аренды кинозала
  | 'cityhall_transfer_cars' // Перевод личного тс в сертификат
  | 'clb_analytics' // clb_analytics
  | 'clear_place' // ... Очистка паркоместа
  | 'cmd_adeldesc' // [A] Очистка описания игрока (/adeldesc)
  | 'cmd_admin_aclear' // ... [A] Очистка розыска (/aclear)
  | 'cmd_aparkcar' // ... [A] Отправка авто на штрафстоянку (/aparkcar)
  | 'cmd_clear' // Очистка розыска
  | 'cmd_deladvertsign' // Удаление таблички /deladvertsign
  | 'cmd_demoute' // ... Увольнение за нарушения (/demoute)
  | 'cmd_dismiss' // ... Увольнение за нарушения (/dismiss)
  | 'cmd_dismiss_demoute' // Увольнение за нарушения (/dismiss &amp; /demoute)
  | 'cmd_freeze_bizslet' // ... Заморозка налогообложения на бизнес
  | 'cmd_freeze_houseslet' // ... Заморозка налогообложения на дом
  | 'cmd_freeze_tax' // Налогобложение
  | 'cmd_freeze_trailer' // ... Заморозка налогов на трейлер
  | 'cmd_givekey' // Передача ключей (/givekey)
  | 'cmd_grppoint' // Выдача RP Points на случайной ситуации
  | 'cmd_notif' // [A] Создание уведомления (/notif)
  | 'cmd_player_clear' // ... Очистка розыска (Игрок)
  | 'cmd_praise' // Выдача похвалы
  | 'cmd_removeitemtrash' // Удаление из мусорки
  | 'cmd_setbizowner' // [A] Установка владельца бизнеса (/setbizowner)
  | 'cmd_sethouseowner' // [A] Установка владельца дома (/sethouseowner)
  | 'cmd_unfreeze_bizslet' // ... Разморозка налогообложения на бизнес
  | 'cmd_unfreeze_houseslet' // ... Разморозка налогообложения на дом
  | 'cmd_unfreeze_trailer' // ... Разморозка налогов на трейлер
  | 'connect' // ... Вход на сервер
  | 'container_bet' // ... Ставка на НФТ контейнер
  | 'container_nft' // НФТ Контейнеры
  | 'container_nft_open' // ... Открытие NFT контейнера
  | 'container_nft_prize' // ... Забирает приз из НФТ Контейнера.
  | 'country_counter' // Подсчет игроков по странам
  | 'coupon_enter' // ... Ввод купонов
  | 'court' // Суды
  | 'court_call_player' // ... Вызовы в суд
  | 'court_create_application' // ... Подача заявления на обжалование приговора
  | 'court_finish_player_process' // ... Приговоры суда
  | 'court_finish_process' // ... Оправдательные приговоры суда
  | 'court_finish_queue' // ... Живая очередь судебных дел
  | 'court_give_tip' // ... Выдача чаевых судье
  | 'court_judge_make' // ... [A] Назначение судьи
  | 'court_judge_unmake' // ... [A] Снятие судьи
  | 'court_start_process' // ... Начало судебного дела
  | 'craft' // Крафт предметов
  | 'craft_fail' // ... ❌ Неудачный крафт предмета
  | 'craft_success' // ... ✅ Успешный крафт предмета
  | 'crash' // Краши
  | 'create_capture_plan' // ... Запланированное сражение банды
  | 'credit' // Кредитные операции
  | 'credit_add' // ... Прибавление кредита
  | 'credit_remove' // ... Погашение кредита
  | 'cureall' // ... Поставить всех на ноги в радиусе
  | 'daily_rewards_level' // ... Установить минимальный уровень для участия в ежедневной награде
  | 'deal_start' // ... Предложение сделки
  | 'debug' // [Debug] Дебаги/Логи/Отслеживание
  | 'debug_killer_killed_player' // ... [Debug] Убийство/Смерть
  | 'def_marker' // Информационный маркер
  | 'def_marker_set' // ... Установка информационного маркера
  | 'def_marker_unset' // ... Удаление информационного маркера
  | 'delbname' // ... Удаление названия бизнеса
  | 'delhname' // ... Удаление название дома
  | 'dellfam' // ... [A] Удаление семьи (/dellfam)
  | 'demorgan_working' // Исправительные работы деморгана
  | 'deposit' // Операции с депозитом (Обычный)
  | 'deposit_add' // ... Пополнение/получение депозита (Обычный)
  | 'deposit_take' // ... Взятие с депозита (Обычный)
  | 'deposit_unban' // Залог на разбан
  | 'deposit_unban_approve' // ... [A] Одобрение залога на разбан
  | 'deposit_unban_create' // ... Внесение залога на разбан
  | 'deposit_unban_refusal' // ... [A] Отклонение залога на разбан
  | 'deposit_unban_return' // ... Возврат залога на разбан
  | 'depozit' // Депозитные операции
  | 'depozit_add' // ... Прибавление депозита
  | 'depozit_remove' // ... Трата депозита
  | 'deputy_biz' // ... Назначение замом бизнеса
  | 'deputy_family' // ... Назначение заместителя семьи
  | 'destroy_capture_plan' // ... Отмена запланированного сражения банды
  | 'diplomacy' // Дипломатия
  | 'diplomacy_offer_peace' // ... Предложение заключения мира
  | 'diplomacy_start_peace' // ... Заключение мира
  | 'diplomacy_start_war' // ... Заключение войны
  | 'diplomacy_stop_peace' // ... Завершение мира
  | 'diplomacy_stop_war' // ... Завершение войны
  | 'disassembly_accs' // Разбор аксессуаров
  | 'disassembly_accs_fail' // ... Неудачный разбор аксессуара
  | 'disassembly_accs_success' // ... Удачный разбор аксессуара
  | 'disassembly_accs_use_plan' // ... Замена характеристик аксессуара
  | 'disconnect' // ... Выход с сервера
  | 'donate' // AZ Coins
  | 'donate_add' // ... Получение AZ Coins
  | 'donate_admin' // ... Выдача доната
  | 'donate_buy_items' // Покупка в донате (новый предмет)
  | 'donate_give' // ... Передача AZ Coins
  | 'donate_packs' // Покупка донат-пакетов
  | 'donate_payment_give' // Получение донат привилегий
  | 'donate_remove' // ... Трата AZ Coins
  | 'driveban' // ... [A] Выдача бан на использование транспорта
  | 'duck_give' // Получение кря-коинов
  | 'duck_remove' // Потратил кря-коинов
  | 'duel_offer' // ... Предложение дуэли
  | 'duel_system' // Система дуэлей
  | 'durak_enter' // Дурак, посадка за стол
  | 'easter_exchange_money' // Обмен аз на пасхальные монеты
  | 'eatall' // ... Пополнить голод в радиусе
  | 'effectx4' // ... Активация эффекта x4
  | 'ekonom' // Изменение экономики
  | 'elixir_master' // Эликсир Мастер
  | 'elixir_master_buy_asc' // Покупка ASC в аукционе Эликсир Мастера
  | 'euro' // Операции с ЕВРО
  | 'euro_add' // ... Получение ЕВРО
  | 'euro_give' // ... Передача ЕВРО
  | 'euro_remove' // ... Трата ЕВРО
  | 'event' // ... Запуск мероприятия
  | 'exchange_property' // Обмен имуществом
  | 'fail_buy_videocard' // ⚠️ Неудачная покупка видеокарты (Ловля)
  | 'fam_delete' // ... Удаление семьи
  | 'fam_sell' // ... Передача семьи игроку
  | 'family' // Семья
  | 'family_apart_reset' // Слет семейной квартиры
  | 'family_buy_upgrade' // ... Покупка улучшений в семью (постоянные)
  | 'family_buy_upgrade_temp' // ... Покупка улучшений в семью (временные)
  | 'family_delete' // ... Удаление семьи
  | 'family_give_money' // ... Пополнение денег на склад семьи
  | 'family_giverank' // ... Изменение ранга
  | 'family_improve_buy' // ... Покупка улучшения семьи
  | 'family_improve_remove' // ... Причины удаления улучшения
  | 'family_invite' // ... Приглашение в семью
  | 'family_setname' // ... Изменения названия
  | 'family_take_money' // ... Взятие денег со склада семьи
  | 'family_uninvite' // ... Изгнание из семьи
  | 'firebase_event' // ... Метрика
  | 'flight_from_lossantos' // Прилёты из Лос Сантоса
  | 'flight_from_vicecity' // Прилёты из Вайс Сити
  | 'flight_ticket_buy' // Покупка билетов
  | 'flight_to_lossantos' // Вылеты в Лос Сантос
  | 'flight_to_vicecity' // Вылеты в Вайс Сити
  | 'flip' // ... [A] Переворот игрока (/flip)
  | 'fortune_wheel_give_prize' // ... Получение приза в колесе фортуны
  | 'fortunewheel' // Колесо Фортуны
  | 'foster' // ... Понижение срока в тюрьме
  | 'fraction' // Организации
  | 'fraction_black_list' // ... Черный список фракции
  | 'fraction_give_money' // ... Пополнение счета организации
  | 'fraction_give_obshak' // ... Кладет в общак фракции/организации
  | 'fraction_mafia_bizwar_create' // ... Планирование сражения за бизнеса
  | 'fraction_mafia_bizwar_destroy' // ... Отмена сражения за бизнес
  | 'fraction_money_add' // ... Начисление денег в организацию
  | 'fraction_promotion_task_complete' // ... Выполнение задания для повышения
  | 'fraction_promotions' // Система повышений во фракциях
  | 'fraction_rp' // ... Подтверждение участия на мероприятие фракции (/fractionrp)
  | 'fraction_sale_rank' // ... Продажа ранга
  | 'fraction_sobes_off' // ... Отмена собеседования во фракции
  | 'fraction_sobes_on' // ... Назначение собеседования во фракции
  | 'fraction_take_obshak' // ... Забирает с общака фракции/организации
  | 'fraction_transfer' // Перевод игрока из фракции в другую
  | 'freeze' // ... [A] Заморозил игрока (/freeze)
  | 'fwarn' // ... Выговор игроку в организации
  | 'gethere' // ... Телепорт к себе
  | 'getip' // ... Получение ип адреса
  | 'gift_add' // Получение gift
  | 'gift_use' // Использование gift
  | 'gifts' // Подарки
  | 'gifts_add' // ... Получение подарков
  | 'gifts_remove' // ... Трата подарков
  | 'give_armyticket' // ... [A] Выдача военного билета (/agl)
  | 'give_benefits' // Выдача льготы
  | 'give_citizen' // ... Выдача гражданства
  | 'give_medcard' // ... [A] Выдача медицинской карты (/agl)
  | 'give_vip' // ... Получение VIP
  | 'givedonate' // ... [A] Передача доната (/givemydonate)
  | 'givegun' // ... Выдача оружия
  | 'giveitem' // ... [A] Выдача предмета (/giveitem)
  | 'givemoney' // ... Выдача денег
  | 'giverank' // ... Повышение
  | 'giveskin' // ... Управление одеждой
  | 'givetempaccess' // Выдача временных аксессуаров
  | 'givetempcar' // Выдача временных авто
  | 'googleauth_attach' // ... Привязка Google Authenticator
  | 'googleauth_detach' // ... Отвязка Google Authenticator
  | 'goto' // ... Телепорт к игроку
  | 'guards_actions' // Взаимодействия с охранником
  | 'gun_sharpening_item_fail' // ... Заточка улучшения оружия (Неудача)
  | 'gun_sharpening_item_success' // ... Заточка улучшения оружия (Удача)
  | 'gunban' // ... [A] Выдача бана на оружие (/gunban)
  | 'gwarn' // ... Спец. выговор участнику фракции
  | 'horse_death' // ... Смерть лошади
  | 'hotel_rented_starting' // Аренда номера в отеле
  | 'house_rent_room_confirm' // Аренда комнаты в доме
  | 'inventory' // Инвентарь
  | 'inventory_add' // ... Получение в инвентарь
  | 'inventory_admin' // ... Выдача предмета админом
  | 'inventory_block_remove' // ... Удаление предмета на рыбалке
  | 'inventory_from_bank_vault' // ... Взятие из хранилища
  | 'inventory_from_barn' // ... Взятие из амбара
  | 'inventory_from_business' // ... Взятие из бизнеса
  | 'inventory_from_camper' // ... Взятие из дома на колесах
  | 'inventory_from_car' // ... Взятие из багажника
  | 'inventory_from_chest' // ... Взятие из шкафа организации
  | 'inventory_from_famflat' // ... Взятие из семейной квартиры
  | 'inventory_from_family_warehouse' // ... Взятие из семейного инвентаря
  | 'inventory_from_fraction_warehouse' // ... Взятие из общака
  | 'inventory_from_hotelroom' // ... Взятие из шкафа номера отеля
  | 'inventory_from_house' // ... Взятие из шкафа
  | 'inventory_from_pawnshop' // ... Взятие из ломбарда
  | 'inventory_from_security' // ... Взятие из инвентаря охранника
  | 'inventory_from_storehouse' // ... ↖️🗄️➖ Взятие из складского помещения
  | 'inventory_from_trailer' // ... Взял из трейлера
  | 'inventory_from_trash' // ... ↖️🗑️➖ Взял из мусорки
  | 'inventory_give' // ... Передача в инвентаре
  | 'inventory_money_from_storehouse' // ... Взял деньги из складского помещения
  | 'inventory_money_to_storehouse' // ... Положил деньги в складское помещение
  | 'inventory_remove' // ... Потеря из инвентаря
  | 'inventory_storage' // Хранилище предметов (Пункт выдачи, storage)
  | 'inventory_storage_auto_trash_can' // ... 📦❌ Автоматическое удаление предметов по времени (Пункт выдачи, storage)
  | 'inventory_storage_delete' // ... 📦➡️🗑️ Выкидывание предмета из хранилища (Пункт выдачи, storage)
  | 'inventory_storage_dump_generate' // ... Генерация хранилища предметов (Свалка)
  | 'inventory_storage_give_items' // ... ➕📦 Выдача предмету игроку в хранилище (Пункт выдачи, storage)
  | 'inventory_storage_send_item' // ... 📦➡️ Отправка предмета в хранилище другому игроку (Пункт выдачи, storage)
  | 'inventory_storage_take_item' // ... ↖️📦➖ Забирает предмет из хранилища /storage (Пункт выдачи, storage)
  | 'inventory_to_bank_vault' // ... Вклад в хранилище
  | 'inventory_to_barn' // ... Вклад в амбар
  | 'inventory_to_business' // ... Вклад в бизнес
  | 'inventory_to_camper' // ... Вклад в дом на колесах
  | 'inventory_to_car' // ... Вклад в багажник
  | 'inventory_to_chest' // ... Положил в шкаф организации
  | 'inventory_to_famflat' // ... Положил в семейную квартиру
  | 'inventory_to_family_warehouse' // ... Положить в семейный инвентарь
  | 'inventory_to_fraction_warehouse' // ... Вклад в общак
  | 'inventory_to_hotelroom' // ... Положил в шкаф номера отеля
  | 'inventory_to_house' // ... Вклад в шкаф
  | 'inventory_to_pawnshop' // ... Положил в ломбард
  | 'inventory_to_security' // ... Вклад в инвентарь охранника
  | 'inventory_to_storehouse' // ... ➡️🗄️➕ Положил в складское помещение
  | 'inventory_to_trailer' // ... Положил в трейлер
  | 'inventory_to_trash' // ... ➡️🗑️➕ Положил в мусорку
  | 'invite' // ... Прием в организацию
  | 'item_upgrade' // Улучшение предмета
  | 'jackcar' // Угон транспорта
  | 'jail' // ... Деморган
  | 'kick' // ... Кик
  | 'kpz' // ... КПЗ
  | 'larec_give_superprize' // Получение супер-призов из ларцов
  | 'larec_items_custom_vehicles' // Открытие ларца кастомных авто
  | 'lavka_player_rent' // Аренда лавки
  | 'leader_capture_freeze' // ... Заморозка сражений лидером (Банды)
  | 'leader_capture_unfreeze' // ... Разморозка сражений лидером (Банды)
  | 'level' // ... Повышение уровня
  | 'login' // ... Авторизация на сервере
  | 'login_setname' // ... Смена ника при авторизации
  | 'lose_vip' // ... Потеря VIP
  | 'lottery_take_prize' // Забор приза с лотереи
  | 'mail' // ... Привязка почты
  | 'mail_add' // ... Получение сообщения на почту
  | 'mail_disable' // ... Выключение защиты по почте
  | 'mail_enable' // ... Включение защиты по почте
  | 'mail_item_add' // ... Добавление предмета на почту
  | 'mail_item_take' // ... Взятие предметов из почты
  | 'mail_remove' // ... Удаление предмета из почты
  | 'mail_system' // Система почты
  | 'mainadmin' // Команды главных администраторов
  | 'makeadmin' // ... Выдача/снятие админки
  | 'makeleader' // ... Выдача/снятие лидерки
  | 'marketplace' // Маркетплейс
  | 'marketplace_sell_biz' // ... Продажа бизнеса на маркетплейса
  | 'marketplace_sell_house' // ... Продажа дома на маркетплейса
  | 'marketplace_set_owner_biz' // ... Установка прав бизнеса
  | 'marketplace_set_owner_house' // ... Установка прав дома
  | 'marketplace_start_sell_biz' // ... Выставление на продажу бизнеса
  | 'marketplace_start_sell_house' // ... Выставление на продажу дома
  | 'marketplace_stop_sell' // ... Снятие с продажи администрацией
  | 'mason_towers' // Mason Towers
  | 'mobile_button_roulette' // Получение рулетки (mobile)
  | 'money' // Денежные операции
  | 'money_add' // ... Получение денег
  | 'money_give' // ... Передача денег
  | 'money_laundering_document' // Использование документа для отмывания денег
  | 'money_remove' // ... Трата денег
  | 'mortgage' // Ипотека
  | 'mortgage_daily_pay' // ... Ежедневная оплата ипотеки
  | 'mortgagesellbiz' // ... Отобран бизнес с ипотеки
  | 'mortgagesellcar' // ... Отобран автомобиль с ипотеки
  | 'mortgagesellhouse' // ... Выставить дом на продажу за ипотеку
  | 'mute' // ... Мут
  | 'newyear2024' // Новый год 2024
  | 'notification_subscribe_token' // Подписка на уведомления
  | 'notify' // ... Отправка уведомления игроку
  | 'numplate_remove' // Снятие автомобильных номеров
  | 'numplate_set' // Установка автомобильных номеров
  | 'ny24_get_gift' // ... Получение подарка под ёлкой
  | 'ny24_send_gift' // ... Отправление подарка игроку
  | 'org_bank_take' // ... Снятие со счета организации
  | 'org_vehicle' // Организационный транспорт
  | 'other' // Другое
  | 'parrot_death' // ... Смерть попугая
  | 'password' // ... Изменение пароля
  | 'patch' // Нашивки
  | 'patch_installation' // ... Установка нашивки
  | 'payday_slet_car_place' // ... Слёт паркоместа (как бизнеса)
  | 'payday_slet_ownable' // Слет транспорта за неуплату налогов
  | 'payday_slet_ownable_noload' // Слёт авто за неуплату налогов (Не загружен)
  | 'payday_slet_vehicle_on_place' // ... Слёт транспорта (который на паркоместе)
  | 'pconfirm_add_new' // ... Отправление имущества на верификацию
  | 'pconfirm_admin_reset' // ... [A] Сброс верификации админом
  | 'pconfirm_auto_confirmed' // ... Авто-подтверждение верификации имущества
  | 'pconfirm_confirmed' // ... Верификация имущества подтверждена
  | 'pconfirm_decline' // ... Верификация имущества отклонена
  | 'pensionleader' // Пенсии
  | 'pensionleader_make' // ... Назначение пенсионера
  | 'pensionleader_uval' // ... Снятие пенсионера
  | 'pgetip' // ... [A] Поиск совпадения IP игрока (/pgetip)
  | 'player' // Действия игрока
  | 'player_farm_received_item' // Получение предмета на ферме
  | 'plpos' // ... Телепортация игрока на указанные координаты
  | 'plveh' // ... [A] Выдача транспорта (/plveh)
  | 'pm' // ... Ответ игроку
  | 'pobjectdel' // Удаление объекта у недвижимости
  | 'pobjectdel_all' // Удаление всех объектов у недвижимости
  | 'poker_start' // Покер. Начало игры
  | 'premium' // ... Премия
  | 'premium_vip_upgrade_fail' // ... Неудачное улучшение Premium VIP
  | 'premium_vip_upgrade_success' // ... Удачное улучшение Premium VIP
  | 'present' // Промокоды /present
  | 'present_activate' // ... Использование /present (Активация)
  | 'present_activate_prize' // ... Использование /present (Награда)
  | 'private_autosalon_vc' // Частные автосалоны VC
  | 'private_bank' // Приватные банки
  | 'private_bank_add_dep' // ... Пополнение депозита игроком (Частный банк)
  | 'private_bank_add_safe' // ... Положил в сейф банка
  | 'private_bank_get_dep' // ... Снятие депозита игроком (Частный банк)
  | 'private_bank_get_safe' // ... Взял из сейфа банка
  | 'private_bank_upgrade_1' // ... Улучшение: Увеличение пополнения депозита (Частный банк)
  | 'private_bank_upgrade_2' // ... Улучшение: Снятие депозита (Частный банк)
  | 'private_fraction' // Частные организации
  | 'private_fraction_add_tax' // ... Изменение налога частной организации
  | 'private_fraction_adm_sale_ban' // ... [A] Блокировка продажи рангов (Частная фракция)
  | 'private_fraction_adm_sale_unban' // ... [A] Разблокировка продажи рангов (Частная фракция)
  | 'private_fraction_bet' // Ставка в аукционе частных организаций
  | 'private_fraction_buy' // Покупка частной организации
  | 'private_fraction_buy_asc' // Покупка ASC на аукционе частных организаций
  | 'private_fraction_makeleader' // ... Назначение лидера частной организации
  | 'private_fraction_sell' // ... Продажа частной организации государству
  | 'private_fraction_sell_admin' // ... [A] Продажа частной фракции (/sellfraction)
  | 'private_fraction_sell_family' // ... Продажа частной организации другой семьи
  | 'private_fraction_uvalleader' // ... Увольнение лидера частной организации
  | 'promo' // Промокоды
  | 'promo_cancel_payout' // ... Отмена выплаты на qiwi
  | 'promo_create' // ... Создание промокода
  | 'promo_enter' // ... Ввод промокода
  | 'promo_set_domain' // ... Изменение промокода
  | 'property_confirmation' // Действия по верификациям покупки имущества
  | 'property_objects' // Предметы недвижимости
  | 'property_objects_destroy' // ... Удаление предмета недвижимости
  | 'property_objects_install' // ... Установка предмета недвижимости
  | 'property_tax' // Начисление налога на имущество
  | 'protect_add' // Принятие крышевания
  | 'protect_remove' // Завершение крышевания
  | 'punish' // ... Повышение срока
  | 'quest' // Взаимодействие с квестами
  | 'quest_basic_logs' // Начальные квесты
  | 'quest_completed' // ... Квест завершён (получена награда)
  | 'quest_completed_legacy' // ... Выполнение обычных квестов (получена награда)
  | 'quest_take_bonus' // Получение бонусного приза категории
  | 'quest_take_reward' // Получение приза за выполнение квеста
  | 'rating_add' // ... Начисление рейтинга
  | 'rating_remove' // ... Снятие рейтинга
  | 'recon' // ... Слежка за игроком
  | 'reconstruction' // Реконструкции
  | 'reconstruction_put_money' // ... Внесение средств в реконструкцию
  | 'reconstruction_status' // ... Обновление статуса акции X4
  | 'ref_coin_add' // Получение реферальных монет
  | 'ref_coin_remove' // Трата реферальных монет
  | 'referal' // ... Реферал
  | 'referal_enter' // Ник пригласившего игрока
  | 'referal_level_reached' // Получение бонуса за реферала
  | 'referal_return' // ... Автовозврат реферала
  | 'register' // ... Регистрация на сервере
  | 'remove_all_pv' // ... Удалить весь личный транспорт
  | 'remove_autoads' // ... [A] Удаление автоматических объявлений (/removeautoad)
  | 'remove_lavka' // ... [A] Удаление лавки игрока
  | 'remove_pt' // ... Удаление личной палатки
  | 'removegnews' // ... Удаление информации об организации
  | 'removeitem' // ... [A] Изъятие предмета из инвентаря (/removeitem)
  | 'removetune' // ... [A] Удаление тюнинга (/removetune)
  | 'removing_guard' // ... Удаление охранника
  | 'rent_accessory' // Аренда аксессуара/предмета у игрока
  | 'rent_car' // ... Аренда транспорта у игрока
  | 'rent_sputnik' // Аренда охранников
  | 'rent_sputnik_accept' // ... Принятие аренды
  | 'rent_sputnik_finish' // ... Завершение аренды охранника
  | 'rent_sputnik_offer' // ... Предложение аренды охранника
  | 'repcars' // ... Починить машины в радиусе
  | 'report_answer' // ... Ответ на репорт
  | 'resetrus' // ... Сброс перевода никнейма игрока
  | 'return_money_bank' // Возврат денег на банк
  | 'return_money_cash' // Возврат денег
  | 'return_money_donate' // Возврат доната
  | 'rmute' // ... [A] Мут репорта (/rmute)
  | 'sa_disable_player' // ... [A] Снятие прав стримера
  | 'sa_enable_player' // ... [A] Выдача прав стримера
  | 'sa_fake_report' // Игрок пишет в репорт от имени стримера
  | 'sa_fake_shout' // Игрок кричит в чат от имени стримера
  | 'search_killer' // Расследование убийств
  | 'search_killer_create' // ... Получение (Создание) бланка расследования
  | 'search_killer_debug' // [Debug] Система расследование
  | 'search_killer_end' // ... Завершение расследования
  | 'search_killer_ondeath' // ... [Debug] Система расследование OnPlayerDeath
  | 'search_killer_onhospital' // ... [Debug] Система расследование OnPlayerHospital
  | 'security' // Безопасность
  | 'security_attach_deattach' // ... Привязка/Отвязка (Безопасность)
  | 'sell_family_gangzone' // Продажа фам. территории
  | 'sell_work_permit_fly' // Продажа разрешения на работу пилотом (ЛВ)
  | 'sell_work_permit_truck' // Продажа разрешения на работу дальнобоем (ЛВ)
  | 'sellbiz' // ... Продажа бизнеса в гос
  | 'sellbiz_admin' // ... Слив бизнеса
  | 'sellbiz_donate' // ... Продажа бизнеса в гос (donate)
  | 'sellbizto' // ... Продажа бизнеса игроку
  | 'sellcar' // ... Продажа транспорта в гос
  | 'sellcar_admin' // ... Слив транспорта
  | 'sellcarto' // ... Продажа транспорта игроку
  | 'sellhouse' // ... Продажа дома в гос
  | 'sellhouse_admin' // ... Слив дома
  | 'sellhouseto' // ... Продажа дома игроку
  | 'sellplot' // ... Продажа садового участка в гос
  | 'sellplot_donate' // ... Продажа садового участка в гос (donate)
  | 'sellplotto' // ... Продажа садового участка игроку
  | 'sellyacht' // ... Продажа семейной яхты
  | 'sellyacht_gos' // ... Слёт семейной яхты в гос
  | 'server' // Работа сервера
  | 'server_settings' // ... Изменения серверного множителя
  | 'server_settings_max' // ... Установить максимальный уровень серверного множителя
  | 'server_settings_min' // ... Установить минимальный уровень серверного множителя
  | 'serverstats' // ... Состояние сервера
  | 'serverstats_1' // [System] Параметры сервера serverstats_1
  | 'serverstats_json' // Техническая статистика сервера
  | 'set_benefit_level' // ... set_benefit_level
  | 'set_business_tax' // ... Начисление налога на бизнес
  | 'set_car_parking' // ... Отправка авто на штрафстоянку игроком
  | 'set_car_tax' // ... Начисление налога на транспорт
  | 'set_car_tax_no_loaded' // ... Начисление налога на транспорт (Не загружено)
  | 'set_cars_parking' // Отправка авто на штрафстоянку
  | 'set_house_tax' // ... Начисление налога на дома
  | 'set_rankname' // ... Изменение названия ранга
  | 'setarmour' // ... [A] Выдача брони (/setarmour)
  | 'setbiz' // ... Передача крыши бизнеса
  | 'setdrugdendrugs' // ... [A] Изменение товаров в притоне укропа
  | 'setfamgangzone' // ... [A] Передача территории семьи
  | 'setfamgarage' // ... Установить позицию семейного гаража
  | 'setfname' // ... Установить название семьи
  | 'setgangzone' // ... Передача гангзоны
  | 'sethp' // ... Выдача хп
  | 'setint' // ... [A] Изменение интерьера игрока (/setint)
  | 'setlicense' // Изменить стоимость лицензии
  | 'setmember' // ... [A] Изменения организации игроку (/setmember)
  | 'setname' // ... Изменение ника
  | 'setname_admin' // ... Смена ника
  | 'setskin' // ... Выдача скина
  | 'setstats' // ... [A] Редактирование аккаунта (/setstat)
  | 'settag' // ... Установка тега
  | 'setvw' // ... [A] Изменение виртуального мира (/setvw)
  | 'sharpening' // Заточка
  | 'sharpening_gun' // Заточка улучшения оружия
  | 'sharpening_item_fail' // ... Заточка предмета (Неудача)
  | 'sharpening_item_success' // ... Заточка предмета (Удача)
  | 'simcard_carnumber_market' // Рынок симкарт/автономеров
  | 'simcard_market_buy' // ... Покупка SIM-карты (Рынок симкарт/автономеров)
  | 'simcard_market_create' // ... Установка SIM-карты на рынке симкарт/автономеров
  | 'skick' // ... [A] Тихий кик (/skick)
  | 'skill' // Навыки оружия
  | 'skill_add' // ... Повышение скилла
  | 'skill_remove' // ... Понижение скилла
  | 'slap' // ... Поджопник
  | 'slapcar' // ... [A] Поджопник машине (/slapcar)
  | 'sort_inventory' // Сортировка инвентаря
  | 'sp' // ... [A] Сказал от имени игрока (/sp)
  | 'spawnplayer' // ... Спавн игроков
  | 'spc' // ... [A] Крикнул от имени игрока (/spc)
  | 'sputnik_characteristics' // ... Характеристики охранника
  | 'sputnik_give_vc_money' // ... Получение VC$ от охранника
  | 'stall' // Киоски (Бизнес аренды предметов)
  | 'stall_add_accessories' // ... Добавление нового предмета в киоск
  | 'stall_clear_accesories' // ... Очистка всех предметов в киоске
  | 'stall_remove_accessories' // ... Забор предмета из киоска
  | 'stall_rent_accessories' // ... Аренда предмета в киоске
  | 'start' // ... Запуск сервера
  | 'start_job' // ... Начало работы
  | 'start_pack_use' // Использование пакета новичка
  | 'stock_sellcar' // [Debug] Слив транспорта в гос (/sellcar)
  | 'stop' // ... Отключение сервера
  | 'stop_job' // ... Завершение работы
  | 'storage_room' // Складское помещение
  | 'switch_warehouse' // ... Открытие / закрытие общака
  | 'take_citizen' // ... Лишение гражданства
  | 'take_endless_addvip' // ... Получил вечный ADD VIP
  | 'talon_anti' // Талон анти...
  | 'talon_anti_demoragn_add' // ... Получение антидеморган талонов
  | 'talon_anti_jail_add' // ... Получение талонов антитюрьмы
  | 'talon_anti_mute_add' // ... Получение антимут талонов
  | 'talon_anti_mute_clear' // ... Отмена выдачи антимут талонов
  | 'talon_x4_payday' // Активация талона X4 PayDay
  | 'tax' // ... Оплата налогов
  | 'tax_meeting' // Слет за неуплату налогов
  | 'tax_meeting_bizz' // ... Слет бизнеса за неуплату налогов
  | 'tax_meeting_house' // ... Слет дома за неуплату налогов
  | 'tech_section_player_informed' // ... [Тех] Уведомления от тех. раздела
  | 'technical_section' // Технический раздел [Тех]
  | 'telegram' // Telegram
  | 'tents' // Система палаток
  | 'tents_delete' // ... Удаление палатки
  | 'tg_attach' // ... Привязка Telegram
  | 'tg_detach' // ... Отвязка Telegram
  | 'tir_give_gun' // Взятие оружие в тире
  | 'tp_admin_zone' // ... [A] Телепорт в админ-зону (/az)
  | 'tradecar' // ... Обмен транспортом
  | 'traffic_ticket' // ... Штраф за проезд на красный
  | 'traffic_ticket_payment' // ... Оплата штрафа за красный свет
  | 'trailer' // Действия с трейлерами
  | 'trailer_delete' // ... Удаление трейлера
  | 'trailer_sale_players' // Продажа трейлера между игроками
  | 'trailer_sell' // ... Продажа трейлера игрока
  | 'transfer_car_org_to_ownable' // ... Перевод т/с из организации в личный
  | 'transfer_car_to_biz' // ... Перевод т/с из личного в бизнес
  | 'transfer_car_to_org' // ... Перевод т/с из личного в организацию
  | 'transfer_car_to_ownable' // ... Перевод т/с из бизнеса в личный
  | 'trash' // ... Выбросить/подобрать предмет в мусорке
  | 'trspawn' // ... [A] Эвакуировал трейлер (/trspawn)
  | 'tsr' // ... Посадить в тюрьму
  | 'tuning' // Тюнинг
  | 'tuning_attach' // ... Установка тюнинга
  | 'tuning_detach' // ... Снятие тюнинга
  | 'tuning_salon_attach' // Установка тюнинга в салоне
  | 'unban' // ... Разбан
  | 'unbanip' // ... Разбан ip адреса
  | 'unbanmp' // ... Снятие блокировки МП
  | 'undriveban' // ... [A] Снятие бана на использование транспорта
  | 'unfreeze' // ... [A] Разморозил игрока (/unfreeze)
  | 'unfwarn' // ... Снять выговор игроку в организации
  | 'ungunban' // ... [A] Снятие бана на оружие (/ungunban)
  | 'ungwarn' // ... Снять спец. выговор участнику фракции
  | 'uninvite' // ... Увольнение из организации
  | 'unjail' // ... Выпуск из деморгана
  | 'unkpz' // ... Выпуск из КПЗ
  | 'unmute' // ... Снятие мута
  | 'unpunish' // ... Освобождение из тюрьмы
  | 'unrmute' // ... [A] Снятие мута репорта (/unrmute)
  | 'untsr' // ... Выпустил с тюрьмы
  | 'unwarn' // ... Снятие варна
  | 'unwarn_talon' // ... Снятие варна
  | 'upgrade_gang_bus_limit' // Улучшение лимита в фургонах банды
  | 'upperadmrep' // ... Повышение репутации администратору
  | 'use_item_sharpening_13' // Использование Заточки +13
  | 'uval' // ... Увольнение
  | 'vc_currency_exchange_buy' // Покупка валюты VC$ (Обмен SA$ на VC$)
  | 'vc_currency_exchange_sell' // Продажа валюты VC$ (Обмен VC$ в SA$)
  | 'vc_flights' // Межсерверные перелеты
  | 'vc_transfer_cars' // Заявление на перенос транспорта c VC
  | 'vehicle_certificate_open' // Открытие сертификатов транспорта
  | 'video_billboards' // Видео билборды
  | 'video_billboards_accept' // ... Видео билборды (Одобрение)
  | 'video_billboards_rejection' // ... Видео билборды (Отказ)
  | 'vip' // VIP Статус
  | 'vip_add_activate' // ... Активация ADD VIP
  | 'vk' // ВКонтакте
  | 'vk_attach' // ... Привязка страницы ВК
  | 'vk_detach' // ... Отвязка страницы ВК
  | 'vkoin' // Операции с VKoin
  | 'vkoin_add' // ... Получение VKoin
  | 'vkoin_remove' // ... Трата VKoin
  | 'vkoin_store_buy' // Покупка предмета в магазине VKoin
  | 'wanted' // ... Розыск
  | 'wanted_passive' // ... Получение розыска (Пассив)
  | 'wanted_type' // Розыск (wanted)
  | 'warn' // ... Варн
  | 'weap' // ... Отобрать оружие у игрока
  | 'weapall' // ... Отобрать оружие у всех игроков
  | 'web_donate' // Донат
  | 'web_donate_error' // Ошибка при выдаче доната через сайт
  | 'youtubers' // Ютуберы
  | 'youtubers_set_level'; // ... [A] Изменение уровня ютубера

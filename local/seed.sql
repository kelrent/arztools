INSERT IGNORE INTO arizona_admins.serverlist (id,servername,connected,public) VALUES (1,'Arizona Swag',1,1);
INSERT IGNORE INTO arizona_auth.servers (id,number,name,admin_settings)
VALUES (1,1,'Swag',JSON_OBJECT('connected',true,'vk',JSON_OBJECT('commands',JSON_OBJECT()),'access',JSON_OBJECT()));
INSERT IGNORE INTO arizona_tools.settings (id,name,arizona) VALUES (1,'settings','{}');
INSERT IGNORE INTO arizona_admins.lvllist (id,lvl,access) VALUES
(1,'Младший модератор','Администратор'),(2,'Модератор','Следящий'),
(3,'Старший модератор','Главный следящий'),(4,'Администратор','Технический администратор'),
(5,'Куратор','Куратор'),(6,'Заместитель ГА','Заместитель ГА'),
(7,'Главный администратор','Главный администратор'),(8,'Спец. администратор','Владелец');
-- save_report and replay use this table, absent from the source dumps.
CREATE TABLE IF NOT EXISTS arizona_tools.reportsarizona (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  server INT NOT NULL,
  auth_id INT NOT NULL,
  admin_nick VARCHAR(30) NOT NULL,
  player_nick VARCHAR(30) NOT NULL,
  question TEXT NOT NULL,
  answer TEXT,
  is_skip TINYINT NOT NULL DEFAULT 0,
  is_fast TINYINT NOT NULL DEFAULT 0,
  is_mobile TINYINT NOT NULL DEFAULT 0,
  timer INT NOT NULL,
  datetime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY by_admin (admin_nick,server,datetime)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS arizona_auth.site_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  login VARCHAR(32), auth INT, action VARCHAR(128), ip VARCHAR(45), user_agent TEXT,
  post_array TEXT, get_array TEXT, user_info TEXT, ru_action VARCHAR(128), record_id INT,
  server INT, request_uri TEXT, session_id VARCHAR(128), request_method VARCHAR(16), domain VARCHAR(255),
  KEY by_user (auth,date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- Custom local IDs outside the original catalogue.
INSERT IGNORE INTO arizona_tools.badges (id,name,str_id,icon,color,hint,rarity) VALUES
(101,'Звезда Swag','swag','STAR','FFD166','Особая награда Arizona Swag',4),
(102,'За помощь','helper','SHIELD_HEART','55D6BE','За помощь игрокам',2),
(103,'Команда Zeno','team','USERS','94AAFF','Команда Zeno Tools',2),
(104,'Корона Swag','swag_crown','CROWN','FFD34E','За вклад в развитие сервера',4),
(105,'Дракон','swag_dragon','DRAGON','EF5959','За выдержку в сложных ситуациях',4),
(106,'Самоцвет','swag_gem','GEM','4ADEFF','За качественные ответы игрокам',2),
(107,'На огне','swag_fire','FIRE','FF853D','За активную неделю',3),
(108,'Молния','swag_bolt','BOLT','FCE85B','За быстрый ответ на репорт',1),
(109,'Доброе сердце','swag_heart','HEART','FF799D','За помощь новичкам',1),
(110,'Ночная смена','swag_ghost','GHOST','BEACFF','За работу в ночное время',2),
(111,'Чемпион','swag_cup','TROPHY','FFBE55','За победу в конкурсе',3),
(112,'Взлёт','swag_rocket','ROCKET','75B9FF','За успешный старт',1),
(113,'Ветеран','swag_medal','MEDAL','73E2AD','За долгую службу на Swag',4);

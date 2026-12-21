# Список кронов для первичной установки:
Поместить данные строки в конец файла `crontab -e`

```sh
## ARIZONA LEADERS: Выбирает результаты случайных ситуаций (среда, суббота)
25 19 * * 3,6   /usr/bin/php path/to/cron/grp_cron.php >/dev/null 2>&1
## ARIZONA LEADERS: Выбирает изменения казны организаций
25 4 * * *  /usr/bin/php path/to/cron/orgbank_cron.php >/dev/null 2>&1
## ARIZONA LEADERS: Выбирает изменение рангов (повышение, инвайты, увольнения) в отдельную таблицу
25 3,15 * * *   /usr/bin/php path/to/cron/rank_cron.php >/dev/null 2>&1
## ARIZONA LEADERS: Обновление лидеров
*/10 * * * *    /usr/bin/php path/to/cron/leaders_cron.php >/dev/null 2>&1
```
export interface IBadgesInfo {
  /** ID бейджика */
  id: number;
  /** Название бейджика */
  name: string | null;
  /** Строковый ID бейджика */
  str_id: string | null;
  /** Иконка бейджика */
  icon: string | null;
  /** Цвет бейджика */
  color: string | null;
  /** Описание бейджика */
  hint: string | null;
  /** Редкость бейджика */
  ratity: number;
}

export interface IAppeals {
  /** Номер обращения */
  id: number;
  /** AUTH ID пользователя */
  user_id: number | null;
  /** Сервер пользователя */
  server: number | null;
  /** Тип обращения (1 = баг / 2 = предложение) */
  type: number | null;
  /** Суть обращения */
  question: string | null;
  /** Ответ на обращение */
  answer: string | null;
  /** Прочитал ли ответ в игре */
  received: number;
  /** Время отправки вопроса */
  timestamp: number;
  /** Дополнительная информация (для type=1) */
  info: string | null;
  /** Хеш-ID обращения (для type=1) */
  url_code: string | null;
}

export interface IReports {
  /** Номер записи */
  id: number;
  /** Сервер */
  server: number;
  /** Auth ID отправителя */
  auth_id?: number | null;
  /** Время отправки */
  datetime: string;
  /** Никнейм отправителя */
  admin_nick?: string | null;
  /** Никнейм игрока задавшего вопрос */
  player_nick?: string | null;
  /** Текст репорта */
  question?: string | null;
  /** Ответ на репорт */
  answer?: string | null;
  /** Является ли быстрым ответом */
  is_fast: boolean;
  /** Является ли пропуском репорта */
  is_skip: boolean;
  /** Время ответа на репорт */
  timer: number;
}

export interface IAccepts {
  /** Номер заявки */
  id: number;
  /** Никнейм пользователя */
  nick: string;
  /** Сервер пользователя */
  server: number;
  /** Дата создания заявки */
  date: string;
  /** Статус заявки */
  status: number;
  /** Получил ли аццепт в игре */
  received: number;
  /** Код подтверждения */
  code: string | null;
  /** VK ID того кто рассмотрел заявку */
  verifier: number;
}

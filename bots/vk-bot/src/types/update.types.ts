export interface IResponseProjectInfo {
  /** Номер версии */
  latest: number;
  /** Версия */
  version: string;
  /** Ссылка для скачивания (SAMP/CRMP) */
  updateurl?: string | null;
  /** Ссылка для скачивания (Arizona V) */
  script_url?: string | null;
  /** Критически важное обновление (Arizona V) */
  critical?: number;
  /** Список изменений */
  changes: string[];
}

/**
 * Асинхронная функция, которая проверяет доступность URL, выполняя запрос HEAD.
 * Если запрос успешен, возвращается HTTP статус, иначе — 0.
 *
 * @param {string} url - URL для проверки.
 * @returns {Promise<number>} HTTP статус или 0 в случае ошибки.
 *
 * @example
 * // Пример использования функции
 * (async () => {
 *   const url = 'https://example.com';
 *   const status = await pingURL(url);
 *
 *   if (status === 200) {
 *     logger.info(`URL ${url} доступен.`);
 *   } else {
 *     logger.error(`URL ${url} недоступен или произошла ошибка.`);
 *   }
 * })();
 */
export default async (url: string): Promise<number> => {
  try {
    const response = await fetch(url.replace(/\[\]/g, ''), { method: 'HEAD' });
    return response.status;
  } catch {
    return 0;
  }
};

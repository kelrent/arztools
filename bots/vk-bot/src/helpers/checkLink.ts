import pingURL from './pingURL';

/**
 * Проверяет доступность ссылки через `pingURL`. Если URL корректен и активен, возвращает его с добавлением `https://`, если протокол не указан.
 *
 * @param {string} link - Ссылка, которую нужно проверить.
 * @returns {Promise<string | null>} - Возвращает форматированный URL, если он доступен, или `null`, если недоступен.
 *
 * @example
 * const validLink = await checkLink('example.com');
 * if (validLink) {
 *   logger.success(`Ссылка активна: ${validLink}`);
 * } else {
 *   logger.warn('Ссылка недоступна');
 * }
 */
export default async (link: string): Promise<string | null> => {
  const formattedLink = link.startsWith('http://') || link.startsWith('https://') ? link : `https://${link}`;
  return (await pingURL(formattedLink)) !== 0 ? formattedLink : null;
};

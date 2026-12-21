import { LINK_PATTERNS } from '~/constants';
import checkLink from './checkLink';

/**
 * Извлекает уникальные ссылки из строки и проверяет их на валидность.
 *
 * @param {string} str - Входная строка для поиска ссылок.
 * @returns {Promise<string[]>} - Промис, который возвращает массив уникальных ссылок.
 */
export default async (str: string): Promise<string[]> => {
  const uniqueLinks = new Set<string>();

  for (const pattern of LINK_PATTERNS) {
    const matches = str.match(pattern);

    if (matches) {
      await Promise.all(
        matches.map(async (match) => {
          const link = await checkLink(match);
          if (link) {
            uniqueLinks.add(link.replace(/^https?:\/\//, ''));
          }
        })
      );
    }
  }

  return Array.from(uniqueLinks);
};

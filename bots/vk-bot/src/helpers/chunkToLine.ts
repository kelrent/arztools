/**
 * Разбивает текст на строки фиксированной длины, стараясь не разрывать слова.
 *
 * @param {string} text - Исходный текст.
 * @param {number} line - Максимальное количество строк в одном чанке (по умолчанию 30).
 * @returns {string[]} Массив строк, каждая из которых содержит не более `line` строк.
 *
 * @example
 * const lines = chunkToLine('Очень длинная строка...', 10);
 * console.warn(lines); // ['Очень', 'длинная', 'строка...']
 */
export default (text: string, line: number = 10): string[] =>
  text
    .trim()
    .split('\n')
    .reduce<string[]>((acc, _, i, arr) => (i % line ? acc : [...acc, arr.slice(i, i + line).join('\n')]), []);

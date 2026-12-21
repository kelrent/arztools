/**
 * Разбивает строку на чанки длиной
 *
 * @param {string} toChunk - Строка, которую нужно разбить на чанки.
 * @param {number} chunkSize - Размер символов в одном чанке.
 * @returns {string[]} Массив строк, где каждая строка — это часть исходной строки длиной до N символов.
 *
 * @example
 * const chunks = chunk('Очень длинная строка...', 1000);
 * logger.warn(chunks); // ['Часть 1', 'Часть 2', ...]
 */
export default (toChunk: string, chunkSize: number): string[] => {
  const lenChunks = Math.ceil(toChunk.length / chunkSize);
  const chunksToReturn = [];

  for (let i = 0; i < lenChunks; i++) {
    const start = i * chunkSize;
    const end = start + chunkSize;
    chunksToReturn.push(toChunk.substring(start, end));
  }

  return chunksToReturn;
};

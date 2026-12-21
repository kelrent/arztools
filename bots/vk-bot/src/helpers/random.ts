/**
 * Возвращает случайный элемент из массива.
 *
 * @param {T[]} array - Массив, из которого будет выбран случайный элемент.
 * @returns {T} Случайный элемент из массива.
 *
 * @example
 * // Пример использования функции
 * const colors = ['red', 'green', 'blue', 'yellow'];
 * const randomColor = getRandomElement(colors);
 * logger.info(randomColor); // Например, 'blue' (значение будет случайным)
 */
export default <T>(array: T[]): T => array[Math.floor(Math.random() * array.length)];

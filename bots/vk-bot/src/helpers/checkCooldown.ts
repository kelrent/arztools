const cooldown = new Map<string, Map<string, number>>();

/**
 * Проверяет, находится ли команда на кулдауне для пользователя, и обновляет время кулдауна.
 *
 * @param {string} userId - ID пользователя, для которого проверяется кулдаун.
 * @param {string} commandName - Имя команды, для которой проверяется кулдаун.
 * @param {number} cooldownAmount - Длительность кулдауна в секундах.
 * @returns {[boolean, number]} - Возвращает массив, где первый элемент — успешность выполнения команды (true, если кулдауна нет), второй элемент — оставшееся время до окончания кулдауна (в секундах).
 *
 * @example
 * const [canExecute, timeLeft] = checkCooldown('user123', 'ping', 5);
 * if (!canExecute) {
 *   logger.warn(`Подождите ${timeLeft.toFixed(1)} секунд перед повторным использованием команды.`);
 * }
 */
export default (userId: string, commandName: string, cooldownAmount: number): [boolean, number] => {
  if (!cooldown.has(userId)) {
    cooldown.set(userId, new Map());
  }

  const timestamps = cooldown.get(userId);
  const now = Date.now();
  const cooldownTime = cooldownAmount * 1000;

  if (timestamps && timestamps.has(commandName)) {
    const expirationTime = (timestamps.get(commandName) ?? 0) + cooldownTime;
    const remainingTime = (expirationTime - now) / 1000;

    if (now < expirationTime) {
      return [false, remainingTime];
    }
  }

  timestamps?.set(commandName, now);
  setTimeout(() => timestamps?.delete(commandName), cooldownTime);

  return [true, 0];
};

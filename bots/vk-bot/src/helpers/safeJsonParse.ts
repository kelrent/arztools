import logger from "~/logger";

/**
 * Безопасно парсит JSON строку с попыткой исправления некорректного формата
 * @param jsonString Строка для парсинга
 * @param fallback Значение по умолчанию в случае ошибки
 * @returns Распарсенное значение или fallback
 */
export function safeJsonParse<T = any>(jsonString: string | null | undefined, fallback: T): T {
  // Проверяем что входной параметр существует и является строкой
  if (!jsonString || typeof jsonString !== 'string') {
    return fallback;
  }

  // Обрабатываем специальный случай с пустым массивом
  if (jsonString.trim() === '[]') {
    try {
      return JSON.parse('[]') as T;
    } catch {
      return fallback;
    }
  }

  try {
    // Сначала пытаемся распарсить как обычный JSON
    return JSON.parse(jsonString) as T;
  } catch (error) {
    try {
      // Если не получилось, пытаемся исправить формат
      let fixedJson = jsonString.toString(); // Убеждаемся что это строка

      // Проверяем, является ли это массивом в неправильном формате
      if (fixedJson.startsWith('[') && fixedJson.endsWith(']')) {
        // Заменяем одинарные кавычки на двойные и убираем лишние пробелы
        fixedJson = fixedJson
          .replace(/'/g, '"')
          .replace(/\s*,\s*/g, ',')
          .replace(/\[\s+/g, '[')
          .replace(/\s+\]/g, ']');

        return JSON.parse(fixedJson) as T;
      }

      // Если это не массив, возвращаем fallback
      return fallback;
    } catch (secondError) {
      logger.warn('Не удалось распарсить JSON:', jsonString, error, secondError);
      return fallback;
    }
  }
}

/**
 * Безопасно парсит массив никнеймов из JSON строки
 * @param jsonString Строка для парсинга
 * @returns Массив никнеймов или пустой массив
 */
export function parseNicknamesArray(jsonString: any): string[] {
  // Приводим к строке если это не строка
  const stringValue = typeof jsonString === 'string' ? jsonString : String(jsonString || '');

  const result = safeJsonParse(stringValue, []);

  // Если результат не массив, пытаемся извлечь никнеймы регулярным выражением
  if (!Array.isArray(result)) {
    const regex = /([A-z0-9]+_[A-z0-9]+)/g;
    const matches = [...stringValue.matchAll(regex)];
    return matches.map((match) => match[1]);
  }

  return result.filter((item: any) => typeof item === 'string');
}

export default safeJsonParse;

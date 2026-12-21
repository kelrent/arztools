import { BaseNameCase } from 'vk-io/lib/api/schemas/objects';
import getFullNameById from './getFullNameById';
import getGroupNameById from './getGroupNameById';

/**
 * Формирует гипперссылку для упоминания пользователя в указанном падеже (если требуется)
 *
 * @param {number} user_id ID пользователя (отрицательный ID для сообществ)
 * @param {string} [pingText] Текст которым нужно упомянуть (вместо имени пользователя)
 * @param {BaseNameCase} [name_case] Падеж (только если не указан `pingText`)
 *
 *
 * - `Nom` - именительный падеж (кто?)
 * - `Gen` - родительный падеж (кого?)
 * - `Dat` - дательный падеж (кому?)
 * - `Acc` - винительный падеж (кого?)
 * - `Ins` - творительный падеж (кем?)
 * - `Abl` - предложный падеж (о ком?)
 *
 * @return Сформированная гипперсылка для упоминания
 */
export default async (user_id: number, pingText?: string, name_case: BaseNameCase = 'Nom'): Promise<string> => {
  if (user_id < 0) {
    const groupId = Math.abs(user_id);

    if (!pingText) {
      const { name } = await getGroupNameById(groupId);
      return `[club${groupId}|${name}]`;
    }

    return `[club${groupId}|${pingText}]`;
  } else {
    if (!pingText) {
      const { name } = await getFullNameById(user_id, name_case);
      return `[id${user_id}|${name}]`;
    }

    return `[id${user_id}|${pingText}]`;
  }
};

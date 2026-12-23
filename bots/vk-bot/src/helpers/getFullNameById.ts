import { BaseNameCase, UsersUserFull } from 'vk-io/lib/api/schemas/objects';
import cacheService from '~/services/cache.service';
import logger from '~/logger';
import vk from '~/bots/vk';

type TypeAnswer = {
  name: string;
  user: UsersUserFull | null;
};

/**
 * Получает имя и фамилию пользователя по его ID
 *
 * @param {number} user_id ID пользователя
 * @param {BaseNameCase} [name_case=Nom] Падеж
 *
 * @return {TypeAnswer} { name: "Имя Фамилия", user: VkUserinfo }
 */
export default async (user_id: number, name_case: BaseNameCase = 'Nom'): Promise<TypeAnswer> => {
  const cacheKey = `vk_name:${user_id}:${name_case}`;
  const cachedData = await cacheService.get<TypeAnswer>(cacheKey);
  if (cachedData !== null) {
    return cachedData;
  }

  const result: TypeAnswer = {
    name: 'Неизвестный пользователь',
    user: null
  };

  try {
    const user = await vk.client.api.users.get({ user_ids: [user_id], name_case });
    const { first_name, last_name } = user[0];

    result.name = `${first_name} ${last_name}`;
    result.user = user[0];
  } catch (error) {
    logger.error(error);
  }

  cacheService.set(cacheKey, result, { lifetime: 3600 });
  return result;
};

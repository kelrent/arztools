import { GroupsGroupFull } from 'vk-io/lib/api/schemas/objects';
import cacheService from '~/services/cache.service';
import logger from '~/logger';
import vk from '~/bots/vk';

type TypeAnswer = {
  name: string;
  group: GroupsGroupFull | null;
};

export default async (group_id: number): Promise<TypeAnswer> => {
  const cacheKey = `vk_group:${group_id}`;
  const cachedData = await cacheService.get<TypeAnswer>(cacheKey);
  if (cachedData !== null) {
    return cachedData;
  }

  const result: TypeAnswer = {
    name: 'Неизвестное сообщество',
    group: null
  };

  try {
    const groups = await vk.client.api.groups.getById({ group_id });
    const group = groups.groups[0];

    result.name = group.name;
    result.group = group;
  } catch (error) {
    logger.error(error);
  }

  cacheService.set(cacheKey, result, { lifetime: 3600 });
  return result;
};


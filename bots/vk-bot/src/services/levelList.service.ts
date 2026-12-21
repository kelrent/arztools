import BaseService from '~/structures/BaseService';
import { ILevelList } from '~/types';

class LevelListService extends BaseService {
  async getLevelListByFilter(gte: number, lte: number) {
    return this.admins.queryBuilder().from<ILevelList>('lvllist').where('id', '>=', gte).andWhere('id', '<=', lte);
  }

  async getLevelListByLevel(lvl: number) {
    return this.admins.queryBuilder().from<ILevelList>('lvllist').where('id', lvl).first();
  }

  async getLevelListByName(name: string) {
    return this.admins.queryBuilder().from<ILevelList>('lvllist').where('lvl', name).first();
  }
}

export default new LevelListService();

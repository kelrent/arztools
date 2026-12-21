import logger from '~/logger';
import BaseService from '~/structures/BaseService';
import { IAuthServer, IAuthUser, IToolsUser } from '~/types';

class AuthService extends BaseService {
  async getUserById(id: number) {
    return this.auth.queryBuilder().from<IAuthUser>('users').where({ id }).first();
  }

  async unbanUser(authId: number) {
    return this.auth.queryBuilder().from<IAuthUser>('users').where('id', authId).update({ ban_until: 0, ban_reason: null });
  }

  async getServerById(id: number) {
    return this.auth.queryBuilder().from<IAuthServer>('servers').where({ number: id }).first();
  }

  async getServers() {
    return this.auth.queryBuilder().from<IAuthServer>('servers').orderBy('number', 'asc');
  }

  async getServersByIDs(ids: number[]) {
    return this.auth.queryBuilder().from<IAuthServer>('servers').whereIn('number', ids).orderBy('number', 'asc');
  }

  async getUsersByVkId(vkId: number) {
    return this.auth.queryBuilder().from<IAuthUser>('users').where({ vk_id: vkId });
  }

  async getUserByVkId(vkId: number) {
    return this.auth.queryBuilder().from<IAuthUser>('users').where({ vk_id: vkId }).first();
  }

  async updateBadges(vkId: number, badges: string) {
    return this.auth.queryBuilder().from<IAuthUser>('users').where({ vk_id: vkId }).update({ badges });
  }

  async updateLogin(id: number, login: string) {
    return this.auth.queryBuilder().from<IAuthUser>('users').where({ id }).update({ login });
  }

  async getUserByIdOrLogin(id: number | string) {
    return this.auth.queryBuilder().from<IAuthUser>('users').where('id', id).orWhere('login', id).first();
  }

  async resetUserVk(id: number) {
    return this.auth.queryBuilder().from<IAuthUser>('users').where({ id }).update({ vk_id: null, vk_name: null });
  }

  async resetUserDiscord(id: number) {
    return this.auth.queryBuilder().from<IAuthUser>('users').where({ id }).update({ ds_id: null, ds_name: null });
  }

  async resetUserPass(id: number) {
    return this.auth.queryBuilder().from<IAuthUser>('users').where({ id }).update({ password: null });
  }

  async updateAddress(id: number, address: string) {
    return this.auth.queryBuilder().from<IAuthServer>('servers').where({ id }).update({ address });
  }

  async getSettingsByServerId(id: number) {
    return this.auth
      .queryBuilder()
      .from<IAuthServer>('servers')
      .select<IAuthServer>('admin_settings')
      .where({ number: id })
      .first()
      .then((result) => JSON.parse(`${result?.admin_settings}`));
  }

  async getServerByNumbers(serverIds: number[]) {
    return this.auth.queryBuilder().from<IAuthServer>('servers').whereIn('number', serverIds).orderBy('number', 'asc');
  }

  async getBadgeCount(id: number) {
    try {
      const result: {
        count: number;
      }[] = await this.auth
        .queryBuilder()
        .from<IAuthUser>('users')
        .count('* as count')
        .whereRaw('JSON_CONTAINS(badges, ?)', [JSON.stringify(id)]);

      return Number(result[0]?.count) || 0;
    } catch (error) {
      logger.error('Ошибка при выполнении запроса:', error);
      return 0;
    }
  }

  async getBadgeInUser(badgeId: number) {
    return this.auth
      .queryBuilder()
      .from('users')
      .whereRaw('JSON_CONTAINS(badges, ?)', [JSON.stringify(badgeId)]);
  }

  async findUser(id: number | string) {
    return this.auth
      .queryBuilder<IAuthUser>()
      .from<IAuthUser>('users')
      .where((builder) => builder.where('id', id).orWhere('ds_id', String(id)).orWhere('vk_id', id))
      .first();
  }

  async updateBlock(id: number, ban_until: number, ban_reason: string) {
    return this.auth.queryBuilder().from<IAuthUser>('users').where({ id }).update({ ban_until, ban_reason });
  }

  async updateUser(id: number, data: Partial<IAuthUser>) {
    return this.auth.queryBuilder().from<IAuthUser>('users').where({ id }).update(data);
  }

  async getTesters(badgeId: number) {
    return this.auth
      .queryBuilder()
      .from<IAuthUser>('users')
      .whereRaw('JSON_CONTAINS(badges, ?)', [JSON.stringify(badgeId)])
      .where('is_staff', 0)
      .orderBy('last_tools_ver', 'desc');
  }

  async getBadgeInUsersOrLastProject(badgeId: number) {
    return this.auth
      .queryBuilder()
      .from('users')
      .from<IAuthUser>('users')
      .where((builder) => {
        builder.whereRaw('JSON_CONTAINS(`badges`, ?)', [JSON.stringify(badgeId)]);
      });
  }

  async updateSettings(id: number, admin_settings: string) {
    return this.auth.queryBuilder().from<IAuthServer>('servers').where({ number: id }).update({ admin_settings });
  }

  async findUserV3({ isReply, user, server, isMention }: { isReply: boolean; user: number | string | null; server: number | null; isMention: boolean }) {
    let result = null;
    if (isReply || isMention) {
      result = await this.auth.queryBuilder().from<IAuthUser>('users').where('vk_id', user).first();
    } else {
      if (Number.isInteger(Number(user))) {
        result = await this.auth.queryBuilder().from<IAuthUser>('users').where('id', user).orWhere('ds_id', String(user)).first();
      } else {
        if (Number.isInteger(server)) {
          const gameinfo = await this.tools.queryBuilder().from<IToolsUser>('users').where('nick', user).andWhere('server', server).whereNotNull('auth_id').first();

          if (gameinfo) {
            result = await this.auth.queryBuilder().from<IAuthUser>('users').where('id', gameinfo.auth_id).first();
          }
        } else {
          const accounts = await this.tools.queryBuilder().from<IToolsUser>('users').where('nick', user).whereNotNull('auth_id');

          if (accounts.length === 1) {
            result = await this.auth.queryBuilder().from<IAuthUser>('users').where('id', accounts[0].auth_id).first();
          }
        }
      }
    }

    return result;
  }

  async findUserV2(user: number | string, auth_id: number | null) {
    return this.auth
      .queryBuilder()
      .from<IAuthUser>('users')
      .modify((builder) => {
        let hasCondition = false;

        if (!isNaN(Number(user))) {
          builder.where('id', user).orWhere('ds_id', String(user)).orWhere('vk_id', user);
          hasCondition = true;
        } else if (auth_id) {
          builder.where('id', auth_id);
          hasCondition = true;
        }

        if (!hasCondition) {
          builder.whereRaw('1=0');
        }
      })
      .first();
  }

  async getServerFormat() {
    return this.auth.queryBuilder().from<IAuthServer>('servers').select<IAuthServer[]>('project', 'number', 'name');
  }

  async updateStreak(id: number, streak: number, streak_max: number) {
    return this.auth.queryBuilder().from<IAuthUser>('users').where({ id }).update({ day_streak: streak, day_streak_max: streak_max });
  }

  async getUsersHasDiscord() {
    return this.auth.queryBuilder().from<IAuthUser>('users').whereNotNull('ds_id').select<IAuthUser[]>('ds_id', 'id');
  }
}

export default new AuthService();

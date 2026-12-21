import BaseService from '~/structures/BaseService';
import { IAccepts, IAppeals, IBadgesInfo, IReports, IToolsUser, IUserDetail } from '~/types';

class ToolsService extends BaseService {
  async getAuthById(id: number) {
    return this.tools.queryBuilder().from<IToolsUser>('users').where({ auth_id: id }).first();
  }

  async findUserByAuthId(id: number) {
    return this.tools.queryBuilder().select<IToolsUser[]>('auth_id', 'nick', 'server', 'level', 'id').from<IToolsUser>('users').where({ auth_id: id }).whereNotNull('auth_id');
  }

  async getUser(nick: string, server: number) {
    return this.tools.queryBuilder().from<IToolsUser>('users').where({ nick, server }).first();
  }

  async getBadges() {
    return this.tools.queryBuilder().from<IBadgesInfo>('badges');
  }

  async findBadge(badgeNameOrId: string | number) {
    return this.tools
      .queryBuilder()
      .from<IBadgesInfo>('badges')
      .where(function () {
        if (!isNaN(Number(badgeNameOrId))) {
          this.where('id', badgeNameOrId);
        } else {
          this.where('str_id', badgeNameOrId);
        }
      })
      .first();
  }

  async getAppealsById(id: number) {
    return this.tools.queryBuilder().from<IAppeals>('appeals').where({ id }).first();
  }

  async updateAppealAnswer(id: number, answer: string) {
    return this.tools.queryBuilder().from<IAppeals>('appeals').where({ id }).update({ answer });
  }

  async getUserInfo(id: number) {
    return this.tools
      .queryBuilder()
      .from<IToolsUser>('users')
      .where({ auth_id: id })
      .whereNotIn('server', [0, 100, 500, 1000, 2000])
      .then((result) => {
        if (result.length === 0) {
          return { nick: false, server: -1, lvl: 0 };
        }

        for (const user of result) {
          const toDate = Math.round((+new Date() / 1000) | 0);
          const WeekAgo = toDate - 7 * 86400;
          const updated = (new Date(user.updated).getTime() / 1000) | 0;

          if (updated > WeekAgo) {
            return { nick: user.nick, server: user.server, lvl: user.level };
          }
        }
        return { nick: null, server: -1, lvl: 0 };
      });
  }

  async getDetailInfoUser(id: number): Promise<null | IUserDetail> {
    if (!id) return null;

    const result = await this.tools
      .queryBuilder()
      .from<IToolsUser>('users')
      .select<IToolsUser>('nick', 'server', 'level', 'updated')
      .whereNotIn('server', [0, 100, 500, 666, 1000, 2000])
      .andWhere({ auth_id: id })
      .orderBy('updated', 'desc')
      .first();

    if (!result) return null;

    const now = Math.floor(Date.now() / 1000);
    const updated = result.updated ? Math.floor(new Date(result.updated).getTime() / 1000) : 0;
    const days = Math.floor((now - updated) / 86400);

    return {
      nick: String(result.nick),
      server: result.server ?? 0,
      lvl: result.level ?? 0,
      days: days >= 0 ? days : 0,
      lastLogin: updated
    };
  }

  async getUsers() {
    return this.tools.queryBuilder().from<IToolsUser>('users');
  }

  async createMessagesArray(
    data: {
      sender: string;
      receiver: number | null;
      text: string;
    }[]
  ) {
    return this.tools
      .queryBuilder()
      .from('messages')
      .insert(data)
      .then((res) => res[0]);
  }
  async createMessage(data: { sender: string; receiver: number | null; text: string }) {
    return this.tools
      .queryBuilder()
      .from('messages')
      .insert(data)
      .then((res) => res[0]);
  }

  async getUsersNotNull(last: number, server: number) {
    let query = this.tools
      .queryBuilder()
      .from<IToolsUser>('users')
      .whereNotNull('auth_id')
      .andWhere('updated', '>=', new Date(last * 1000).toISOString());

    if (server !== -1) {
      query = query.andWhere('server', server);
    }

    return query;
  }

  async getUserByNickAndServer(nick: string, server: number) {
    return this.tools.queryBuilder().from<IToolsUser>('users').whereNotNull('auth_id').where({ nick, server }).first();
  }

  async getUserByNick(nick: string, server: number) {
    return this.tools.queryBuilder().from<IToolsUser>('users').where({ nick, server }).first();
  }

  async resetAuth(id: number) {
    return this.tools.queryBuilder().from<IToolsUser>('users').where({ id }).update({ auth_id: null });
  }

  async findUsersByNick(nick: string | number, server: number | null) {
    let query = this.tools.queryBuilder().from<IToolsUser>('users').whereNotNull('auth_id').andWhere('nick', nick);

    if (server) {
      query = query.andWhere('server', server);
    }

    return query;
  }

  async updateVSerial(id: number, value: bigint | null) {
    return this.tools.queryBuilder().from<IToolsUser>('users').where({ id }).update({ v_serial: value });
  }

  async fetchPlatformStats(platformKey: string, date1: number | string, date2: number | string, allTime: boolean) {
    const queryBuilder = this.tools.queryBuilder().from('downloads').where('target', 'like', platformKey);

    if (!allTime) {
      queryBuilder.where('datetime', '>=', new Date(date1).toISOString()).where('datetime', '<', new Date(date2).toISOString());
    }

    const allQuery = queryBuilder.clone().count();

    const uniqueQuery = queryBuilder.clone().select('ip').groupBy('ip').count();

    const [allResult, uniqueResult] = await Promise.all([allQuery, uniqueQuery]);

    const all = allResult[0]['count(*)']; // общее количество
    const unique = uniqueResult.length; // количество уникальных IP

    return [all, unique];
  }

  async isTools(nick: string, server: number) {
    return this.tools
      .queryBuilder()
      .from('users')
      .where({ nick, server })
      .where('nick', nick)
      .andWhere('server', server)
      .andWhere('updated', '>=', this.tools.raw('NOW() - INTERVAL 120 SECOND'))
      .first()
      .then((result) => (!result ? '🚫' : '✅'))
      .catch(() => '❓');
  }

  generateQueryBuilds() {
    return this.tools.queryBuilder().from<IToolsUser>('users').select('nick', 'server', 'version', 'updated').where('updated', '>=', this.tools.raw('NOW() - INTERVAL 1 DAY'));
  }

  async getCountReport(type: 'arizona' | 'rodina', auth_id: number) {
    return this.tools
      .queryBuilder()
      .from<IReports>(`reports${type}`)
      .where('auth_id', auth_id)
      .count({ count: '*' })
      .first()
      .then((result) => result?.count ?? 0);
  }

  async createAccept(data: Partial<IAccepts>) {
    return this.tools
      .queryBuilder()
      .from<IAccepts>('accepts')
      .insert(data)
      .then((res) => res[0]);
  }

  async getLastAccept(nick: string, server: number) {
    return this.tools.queryBuilder().from<IAccepts>('accepts').where({ nick, server }).orderBy('date', 'desc').first();
  }

  async updateAcceptStatus(id: number, status: number, verifier: number, code: string | null) {
    return this.tools.queryBuilder().from<IAccepts>('accepts').where({ id }).update({ status, verifier, code });
  }
}

export default new ToolsService();

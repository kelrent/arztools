import BaseService from '~/structures/BaseService';
import { IAdminUser, IAuthServer, IServerList, IServerStats } from '~/types';

class ConferenceService extends BaseService {
  async getServer(id: number) {
    return this.admins.queryBuilder().from<IServerList>('serverlist').where('id', id).first();
  }

  async getAllServers(project?: 'Arizona RP' | 'Rodina RP' | 'Arizona V') {
    const query = this.auth.queryBuilder().from<IAuthServer>('servers').where('type', '=', 'PROD');

    if (project !== undefined) {
      query.andWhere('project', '=', project);
    }

    return query.orderBy('number', 'asc');
  }

  async getServerName(id: number) {
    return this.auth
      .queryBuilder()
      .from<IAuthServer>('servers')
      .where('number', id)
      .first()
      .then((result) => (result ? result.name : 'Неизвестный'));
  }

  async getFullServerName(id: number) {
    return this.auth
      .queryBuilder()
      .from<IAuthServer>('servers')
      .where('number', id)
      .first()
      .then((result) => (result ? `${result.project} ${result.name} [${result.number}]` : `Неизвестный сервер [${id}]`));
  }

  async updateAcceptNick(serverId: number, acceptnick: string) {
    return this.admins.queryBuilder().from<IServerList>('serverlist').where('id', serverId).update({ acceptnick });
  }

  async getPublicByServer(server: number) {
    return this.admins.queryBuilder().from<IServerList>('serverlist').where('id', server).andWhere('public', '>', 0).first();
  }

  async updateChangeUpByServerId(
    serverId: number,
    type: 'obzvon' | 'leader' | 'vosst' | 'perevod' | 'judge',
    value: Record<
      number,
      {
        days: number;
        reputation: number;
      }
    >
  ) {
    return this.admins
      .queryBuilder()
      .from<IServerList>('serverlist')
      .where('id', serverId)
      .update({ [type]: JSON.stringify(value) });
  }

  async updateViolationsLimit(serverId: number, type: 'reprimands' | 'warns' | 'jb', limit: number) {
    await this.admins.queryBuilder().from<IAdminUser>('users').where({ server: serverId }).update(type, 0);

    await this.admins.queryBuilder().from<IServerList>('serverlist').where({ id: serverId }).update(type, limit);

    return await this.getViolationsLimit(serverId, 'all');
  }

  async getViolationsLimit(serverId: number, type: 'reprimands' | 'warns' | 'jb' | 'all') {
    const fields = type === 'all' ? ['reprimands', 'warns', 'jb'] : [type];

    return this.admins
      .queryBuilder()
      .from<IServerList>('serverlist')
      .where({ id: serverId })
      .select(...fields)
      .first();
  }

  async updateLevelPass(serverId: number, value: Record<string, string>) {
    return this.admins
      .queryBuilder()
      .from<IServerList>('serverlist')
      .where('id', serverId)
      .update({ lvlpass: JSON.stringify(value) });
  }

  async updateServerStatInfo(serverId: number, r_count: number, a_count: number, p_count: number) {
    return this.tools.queryBuilder().from<IServerStats>('serverstats').insert({
      server_id: serverId,
      report_count: r_count,
      admins_count: a_count,
      players_count: p_count
    });
  }

  async updateServerStaffInfo(serverId: number, staff: any[]) {
    return this.auth
      .queryBuilder()
      .from<IAuthServer>('servers')
      .where('number', serverId)
      .update({ staff: JSON.stringify(staff) });
  }
}

export default new ConferenceService();

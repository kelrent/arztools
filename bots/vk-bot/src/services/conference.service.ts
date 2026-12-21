import BaseService from '~/structures/BaseService';
import { IConferences } from '~/types';

class ConferenceService extends BaseService {
  async getConference(peer: number) {
    return this.admins.queryBuilder().from<IConferences>('conferences').where('peer', peer).first();
  }

  async getConferences(server: number, peer: number) {
    return this.admins.queryBuilder().from<IConferences>('conferences').where({ server, peer });
  }

  async createConference(peer: number, server: number, name: string) {
    return this.admins
      .queryBuilder()
      .from<IConferences>('conferences')
      .insert({ peer, server, name })
      .then((res) => res[0]);
  }

  async getConferenceRequired(server: number, type: 'addadm' | 'addhelp' | 'badm' | 'kick') {
    return this.admins
      .queryBuilder()
      .from<IConferences>('conferences')
      .where({ server, [type]: 1 })
      .andWhere('peer', '>', 0)
      .andWhere('uid', '>', 0);
  }

  async updateConferenceInBoolean(id: number, type: 'admin' | 'chief' | 'tech' | 'zapros' | 'develop' | 'kick', value: boolean) {
    return this.admins
      .queryBuilder()
      .from<IConferences>('conferences')
      .where({ id })
      .update({ [type]: value });
  }

  async deleteConference(id: number) {
    return this.admins.queryBuilder().from<IConferences>('conferences').where({ peer: id }).delete();
  }

  async getConferenceAccepts(server: number) {
    return this.admins.queryBuilder().from<IConferences>('conferences').where({ server, accept: 1 }).andWhere('peer', '>', 0);
  }

  async getConferencesByServerIdAndNotNullUID(server: number) {
    return this.admins.queryBuilder().from<IConferences>('conferences').where({ server }).whereNotNull('uid');
  }

  async getConferenceByServerId(isServerCheck: boolean, server?: number) {
    const query = this.admins.queryBuilder().from<IConferences>('conferences').where('peer', '>', 0);

    if (isServerCheck && server !== undefined) {
      query.andWhere({ server });
    }

    return query;
  }

  async updateAccessById(id: number, access: number) {
    return this.admins.queryBuilder().from<IConferences>('conferences').where({ id }).update({ access });
  }

  async getConferenceOnlyHelpers(server: number) {
    return this.admins.queryBuilder().from<IConferences>('conferences').where({ server, helper: 1 }).andWhere('peer', '>', 0);
  }

  async getConferenceOnlyAdmins(server: number) {
    return this.admins.queryBuilder().from<IConferences>('conferences').where({ server, admin: 1 }).andWhere('peer', '>', 0);
  }

  async getConferenceAddAdminLvlUp(server: number) {
    return this.admins.queryBuilder().from<IConferences>('conferences').where('admin', true).andWhere('helper', false).andWhere('uid', '>', 0).andWhere('peer', '>', 0).andWhere('server', server);
  }

  async getConferenceAllAdmins(server: number) {
    return this.admins
      .queryBuilder()
      .from<IConferences>('conferences')
      .where('server', server)
      .andWhere('peer', '!=', 0)
      .andWhere(function () {
        this.where('admin', true).orWhere('helper', true);
      });
  }

  async getConferenceOnlyChief() {
    return this.admins.queryBuilder().from<IConferences>('conferences').where('chief', true).andWhere('peer', '>', 0);
  }

  async updateUIDById(id: number, uid: number) {
    return this.admins.queryBuilder().from<IConferences>('conferences').where({ id }).update({ uid });
  }

  async updateConferenceById(id: number, data: { [key: string]: boolean }) {
    return this.admins.queryBuilder().from<IConferences>('conferences').where({ id }).update(data);
  }

  async getConferenceOnlyTech(server: number) {
    return this.admins.queryBuilder().from<IConferences>('conferences').where('tech', true).andWhere('peer', '>', 0).andWhere('server', server);
  }

  async getTechConferences(server: number) {
    return this.admins
      .queryBuilder()
      .from<IConferences>('conferences')
      .where('server', server)
      .andWhere('peer', '>', 0)
      .andWhere(function () {
        this.where('zapros', true).orWhere('techitog', true);
      });
  }

  async getConferencesOnlyZapros(server: number) {
    return this.admins.queryBuilder().from<IConferences>('conferences').where('server', server).andWhere('peer', '>', 0).andWhere('zapros', true);
  }
}

export default new ConferenceService();

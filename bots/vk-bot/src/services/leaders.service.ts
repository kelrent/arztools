import BaseService from '~/structures/BaseService';
import { ILeadersConference, ILeadersUser } from '~/types';

class LeadersService extends BaseService {
  async getProfileByVK(vk_id: number): Promise<ILeadersUser> {
    return this.leaders.queryBuilder().from<ILeadersUser>('users').where('vkid', vk_id.toString()).first<ILeadersUser>();
  }

  async getConference(id: number | undefined, mainpeer: number | undefined, rootpeer: number | undefined): Promise<ILeadersConference> {
    return this.leaders
      .queryBuilder()
      .from<ILeadersConference>('conferences')
      .where((builder) => {
        const condition = id || mainpeer || rootpeer;
        if (condition) {
          builder.where(condition.toString(), condition);
        }
      })
      .first<ILeadersConference>();
  }

  async getAllServerConferences(server: number): Promise<ILeadersConference[]> {
    return this.leaders.queryBuilder().from<ILeadersConference>('conferences').where({ server });
  }

  async addConference(mainpeer: number, rootpeer: number, server: number): Promise<number> {
    return this.leaders
      .queryBuilder()
      .from<ILeadersConference>('conferences')
      .insert({ mainpeer, rootpeer, server })
      .then((res) => res[0]);
  }

  async deleteConference(id: number | undefined, mainpeer: number | undefined, rootpeer: number | undefined): Promise<void> {
    return this.leaders
      .queryBuilder()
      .from<ILeadersConference>('conferences')
      .where((builder) => {
        const condition = id || mainpeer || rootpeer;
        if (condition) {
          builder.where(condition.toString(), condition);
        }
      })
      .delete();
  }

  async deleteAllServerConferences(server: number): Promise<void> {
    return this.leaders.queryBuilder().from<ILeadersConference>('conferences').where({ server }).delete();
  }

  async getConferenceSpheres(id: number): Promise<number[]> {
    const result = await this.leaders.queryBuilder().from<ILeadersConference>('conferences').where({ id }).select('spheres').first();

    return result?.spheres || [];
  }

  async addSphereToConference(id: number, sphereId: number): Promise<boolean> {
    const currentSpheres = await this.getConferenceSpheres(id);
    if (currentSpheres.includes(sphereId)) {
      return false;
    }

    await this.leaders
      .queryBuilder()
      .from<ILeadersConference>('conferences')
      .where({ id })
      .update({ spheres: [...currentSpheres, sphereId] });

    return true;
  }

  async removeSphereFromConference(id: number, sphereId: number): Promise<boolean> {
    const currentSpheres = await this.getConferenceSpheres(id);
    if (!currentSpheres.includes(sphereId)) {
      return false;
    }

    await this.leaders
      .queryBuilder()
      .from<ILeadersConference>('conferences')
      .where({ id })
      .update({
        spheres: currentSpheres.filter((sphere) => sphere !== sphereId)
      });

    return true;
  }

  async hasSphereInConference(id: number, sphereId: number): Promise<boolean> {
    const spheres = await this.getConferenceSpheres(id);
    return spheres.includes(sphereId);
  }

  async setConferenceSpheres(id: number, sphereIds: number[]): Promise<void> {
    await this.leaders.queryBuilder().from<ILeadersConference>('conferences').where({ id }).update({ spheres: sphereIds });
  }
}

export default new LeadersService();

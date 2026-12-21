import BaseService from '~/structures/BaseService';
import { AdminsLevel, IAdmForm, IAdminUser, IArchive, IInActive, ILog, IOnline, IServerList } from '~/types';
import serversService from './servers.service';

class AdminsService extends BaseService {
  public readonly adminLevels = [
    'Игрок',
    'Младший модератор',
    'Модератор',
    'Старший модератор',
    'Администратор',
    'Куратор',
    'Заместитель Главного Администратора',
    'Главный Администратор',
    'Спец. Администратор'
  ];

  async getAdminByVkIdAndActive(vkId: number) {
    return this.admins.queryBuilder().from<IAdminUser>('users').where('vkid', vkId).andWhere('accept', 1).andWhere('access', '>', 0).first<IAdminUser>();
  }

  async getAdminByVkId(vkId: number) {
    return this.admins.queryBuilder().from<IAdminUser>('users').where('vkid', 'like', vkId).first<IAdminUser>();
  }

  async getAdminByNickAndServer(nick: string, serverId: number) {
    return this.admins.queryBuilder().from<IAdminUser>('users').where('nick', nick).andWhere('server', serverId).first<IAdminUser>();
  }

  async updateAccess(id: number, access: number) {
    return this.admins.queryBuilder().from<IAdminUser>('users').where({ id }).update({ access });
  }

  async updateServerId(vkid: number, server: number) {
    return this.admins.queryBuilder().from<IAdminUser>('users').where({ vkid }).update({ server });
  }

  async getAdminsByLevel(lvl: number): Promise<IAdminUser[]> {
    return this.admins.queryBuilder().from<IAdminUser>('users').where('lvl', lvl).where('accept', 1).andWhere('access', '>', 0);
  }

  async getAdminsByServer(server: number): Promise<IAdminUser[]> {
    return this.admins.queryBuilder().from<IAdminUser>('users').where('server', server).where('accept', 1).andWhere('access', '>', 0).orderBy('lvl', 'desc');
  }

  async getAdminsByServerAndLvl(server: number, levels: number[]): Promise<IAdminUser[]> {
    return this.admins.queryBuilder().from<IAdminUser>('users').where('server', server).andWhere('accept', 1).andWhere('access', '>', 0).andWhere('lvl', 'in', levels);
  }

  async getFindAdmin(user: string | number | undefined, server: number, need_reg: boolean = true) {
    return this.admins
      .queryBuilder()
      .from<IAdminUser>('users')
      .where((query) => {
        if (typeof user === 'number' || (typeof user === 'string' && /^\d+$/.test(user))) {
          query.where('vkid', Number(user));
        } else if (typeof user === 'string') {
          query.where('nick', user).orWhere('prefix', 'like', `%${user}%`);
        }
      })
      .andWhere('registration', need_reg ? 1 : 0)
      .andWhere('server', server)
      .first<IAdminUser>();
  }

  async updatePost(id: number, post: string) {
    return this.admins.queryBuilder().from<IAdminUser>('users').where({ id }).update({ post });
  }

  async updateInUpLvl(
    id: number,
    {
      lvl,
      days,
      promoted,
      reputation
    }: {
      lvl: number;
      days: number;
      promoted: number;
      reputation?: number;
    }
  ) {
    const updateData: any = {
      lvl,
      days,
      promoted
    };

    if (reputation !== -1) {
      updateData.plusrep = 0;
    }

    return this.admins.queryBuilder().from<IAdminUser>('users').where({ id }).update(updateData);
  }

  async getAdminsGa(access: number, server: number) {
    return this.admins.queryBuilder().from<IAdminUser>('users').where('access', '>=', access).andWhere('server', server).andWhere('accept', 1).andWhere('nick', '!=', 'Jeffy_Cosmo'); // лее че за кастыл балять
  }

  async getFindAdminByOtherOption(userId: number, nick: string, server: number) {
    return this.admins
      .queryBuilder()
      .from<IAdminUser>('users')
      .where(function () {
        this.where('vkid', userId);
        if (nick !== '') {
          this.orWhere('nick', 'like', nick).orWhere('prefix', 'like', nick).orWhere('discord', 'like', nick);
        }
      })
      .andWhere('server', server)
      .orderBy('id', 'desc')
      .first<IAdminUser>();
  }

  async getLastLogs(userId: number, server: number) {
    return this.admins.queryBuilder().from<ILog>('logs').where('vkuser', userId).andWhere('server', server).orderBy('time', 'desc').limit(10);
  }

  async getLogs(userId: number, server: number) {
    return this.admins.queryBuilder().from<ILog>('logs').where({ vkuser: userId, server }).orderBy('time', 'desc');
  }

  async createLog(data: { server: number; vkuser: number; log: string }) {
    return this.admins
      .queryBuilder()
      .from<ILog>('logs')
      .insert({
        server: data.server,
        time: Date.now() / 1000,
        vkuser: data.vkuser,
        log: data.log
      });
  }

  async getLogsInFilter(server: number, query: string | string[], time: number) {
    return this.admins
      .queryBuilder()
      .from<ILog>('logs')
      .where('server', server)
      .where('time', '>', time)
      .where(function () {
        if (Array.isArray(query)) {
          this.where('log', 'like', `%${query[0]}%`).orWhere('logs.log', 'like', `%${query[1]}%`);
        } else {
          this.where('log', 'like', `%${query}%`);
        }
      })
      .orderBy('time', 'desc');
  }

  async updateNickname(id: number, nick: string) {
    return this.admins.queryBuilder().from<IAdminUser>('users').where({ id }).update({ nick });
  }

  async updateAdmin(id: number, data: Partial<IAdminUser>) {
    return this.admins.queryBuilder().from<IAdminUser>('users').where({ id }).update(data);
  }

  async updateCount(id: number, action: 'set' | 'add' | 'remove', type: keyof IAdminUser, value: number) {
    if (action === 'add') {
      return this.admins.queryBuilder().from<IAdminUser>('users').where({ id }).increment(type, value);
    } else if (action === 'set') {
      return this.admins.queryBuilder().from<IAdminUser>('users').where({ id }).update(type, value);
    } else if (action === 'remove') {
      return this.admins.queryBuilder().from<IAdminUser>('users').where({ id }).decrement(type, value);
    }
  }

  async getCountUserViolations(user_id: number) {
    const result = await this.admins.queryBuilder().from<IAdminUser>('users').where({ id: user_id }).select('jb', 'warns', 'reprimands').first();

    return result || null;
  }

  async setUserJB(user_for: IAdminUser, user_by: IAdminUser | false, count: number, reason: string, limit: number) {
    const jb = count % limit <= 0 ? 0 : count % limit;

    const result = await this.admins.queryBuilder().from<IAdminUser>('users').where({ id: user_for.id }).update('jb', jb);

    if (result !== 0) {
      const log_user_for = `<a href="user.php?id=${user_for.id}">${user_for.nick}</a>`;
      let log_user_by = 'Система';
      if (user_by) {
        const post = user_by.post || AdminsLevel[user_by.lvl];
        log_user_by = `${post} <a href="user.php?id=${user_by.id}">${user_by.nick}</a>`;
      }

      await this.createLog({
        server: user_for.server,
        vkuser: user_for.vkid,
        log: `${log_user_by} установил(а) ${count} из ${limit} жалоб администратору ${log_user_for} по причине "${reason}" (до этого было: ${user_for.jb} из ${limit})`
      });

      const new_warns = (count / limit) | 0;
      if (new_warns > 0) {
        const { warns: maxWarns } = await serversService.getViolationsLimit(user_for.server, 'warns');
        await this.setUserWarns(user_for, false, user_for.warns + new_warns, 'Преобразование жалоб в предупреждение', maxWarns);
      }

      return true;
    }

    return false;
  }

  async setUserWarns(user_for: IAdminUser, user_by: IAdminUser | false, count: number, reason: string, limit: number) {
    const warns = count % limit <= 0 ? 0 : count % limit;

    const result = await this.admins.queryBuilder().from<IAdminUser>('users').where({ id: user_for.id }).update('warns', warns);

    if (result !== 0) {
      const log_user_for = `<a href="user.php?id=${user_for.id}">${user_for.nick}</a>`;
      let log_user_by = 'Система';
      if (user_by) {
        const post = user_by.post || AdminsLevel[user_by.lvl];
        log_user_by = `${post} <a href="user.php?id=${user_by.id}">${user_by.nick}</a>`;
      }

      await this.createLog({
        server: user_for.server,
        vkuser: user_for.vkid,
        log: `${log_user_by} установил(а) ${count} из ${limit} предупреждений администратору ${log_user_for} по причине "${reason}" (до этого было: ${user_for.jb}/${limit})`
      });

      const new_preds = (count / limit) | 0;
      if (new_preds > 0) {
        const { reprimands: maxPreds } = await serversService.getViolationsLimit(user_for.server, 'reprimands');
        await this.setUserPreds(user_for, false, user_for.reprimands + new_preds, 'Преобразование предупреждений в выговор', maxPreds);
      }

      return true;
    }

    return false;
  }

  async setUserPreds(user_for: IAdminUser, user_by: IAdminUser | false, count: number, reason: string, limit: number) {
    const preds = Math.max(0, count);

    const result = await this.admins.queryBuilder().from<IAdminUser>('users').where({ id: user_for.id }).update('reprimands', preds);

    if (result !== 0) {
      const log_user_for = `<a href="user.php?id=${user_for.id}">${user_for.nick}</a>`;
      let log_user_by = 'Система';
      if (user_by) {
        const post = user_by.post || AdminsLevel[user_by.lvl];
        log_user_by = `${post} <a href="user.php?id=${user_by.id}">${user_by.nick}</a>`;
      }

      await this.createLog({
        server: user_for.server,
        vkuser: user_for.vkid,
        log: `${log_user_by} установил(а) ${count} из ${limit} выговоров администратору ${log_user_for} по причине "${reason}" (до этого было: ${user_for.jb}/${limit})`
      });

      return true;
    }

    return false;
  }

  async getCountZam(server: number, access: number) {
    return this.admins
      .queryBuilder()
      .from<IAdminUser>('users')
      .where('access', access)
      .andWhere('server', server)
      .then((res) => res.length);
  }

  async findArchive(id: number) {
    return this.admins.queryBuilder().from<IArchive>('admarchive').where({ id }).orderBy('id', 'desc').first();
  }

  async updateAccept(id: number) {
    return this.admins.queryBuilder().from<IAdminUser>('users').where({ id }).update({
      accept: 1
    });
  }

  async deactiveAccount(id: number) {
    return this.admins.queryBuilder().from<IAdminUser>('users').where({ id }).update({
      access: 0,
      accept: 0,
      registration: 0
    });
  }

  async getOpenArchive(server: number) {
    return this.admins.queryBuilder().from<IArchive>('admarchive').where('server', server).andWhere('sending', 0);
  }

  async getArchiveById(id: number) {
    return this.admins.queryBuilder().from<IArchive>('admarchive').where({ id }).first();
  }

  async updateSendingArchive(id: number, sending: number) {
    return this.admins.queryBuilder().from<IArchive>('admarchive').where({ id }).update({ sending });
  }

  async createUser(data: Partial<IAdminUser>) {
    return this.admins.queryBuilder().from<IAdminUser>('users').insert(data);
  }

  async updateUser(id: number, data: Partial<IAdminUser>) {
    return this.admins.queryBuilder().from<IAdminUser>('users').where({ id }).update(data);
  }

  async createArchive(data: Partial<IArchive>) {
    return this.admins.queryBuilder().from<IArchive>('admarchive').insert(data);
  }

  async findArchiveAdminByNick(vk: number, server: number) {
    return this.admins.queryBuilder().from<IArchive>('admarchive').where('vk', vk).andWhere('server', server).orderBy('id', 'desc').first();
  }

  async getAdmins() {
    return this.admins.queryBuilder().from<IAdminUser>('users');
  }

  async getAdminOnline(server: number, nick: string, date: Date) {
    return this.admins.queryBuilder().from<IOnline>('online').where('server', server).andWhere('nick', nick).andWhere('date', date.toISOString().split('T')[0]).first();
  }

  async updateAdminOnline(id: number, data: Partial<IOnline>) {
    return this.admins.queryBuilder().from<IOnline>('online').where({ id }).update(data);
  }

  async createAdminOnline(data: Partial<IOnline>) {
    return this.admins.queryBuilder().from<IOnline>('online').insert(data);
  }

  async getInactiveById(id: number) {
    return this.admins.queryBuilder().from<IInActive>('inactives').where({ id }).first();
  }

  async getInactiveByVkId(vkId: number, nick: string, server: number, status: number, date: number) {
    return this.admins.queryBuilder().from<IInActive>('inactives').where('vkid', vkId).andWhere('status', status).andWhere('nick', nick).andWhere('server', server).andWhere('start', '>', date);
  }

  async updateInactiveStatus(id: number, status: number, admin: number) {
    return this.admins.queryBuilder().from<IInActive>('inactives').where({ id }).update({ status, admin });
  }

  async isForm(vkid: number) {
    return this.admins
      .queryBuilder()
      .from<IAdmForm>('admform')
      .where('vkid', 'like', vkid)
      .andWhere('status', 0)
      .andWhere('time', '>', Math.floor(Date.now() / 1000) - 24 * 60 * 60)
      .orderBy('id', 'desc')
      .first();
  }

  async createForm(data: Partial<IAdmForm>) {
    this.admins.queryBuilder().from<IAdmForm>('admform').where({ status: 0, vkid: data.vkid }).update({ status: 3 });

    return this.admins.queryBuilder().from<IAdmForm>('admform').insert(data);
  }

  async getFormById(id: number) {
    return this.admins.queryBuilder().from<IAdmForm>('admform').where({ id }).first();
  }

  async updateForm(id: number, data: Partial<IAdmForm>) {
    return this.admins.queryBuilder().from<IAdmForm>('admform').where({ id }).update(data);
  }

  async getScores(server: number) {
    return this.admins
      .queryBuilder()
      .from<IServerList>('serverlist')
      .where({ id: server })
      .then((res) => {
        if (res.length < 1) {
          return null;
        }

        return JSON.parse(`${res[0].scores}`);
      });
  }
}

export default new AdminsService();

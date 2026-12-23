import type { Knex } from 'knex';

export function issueOwnerInvite(db: Knex, owner: number) {
  return db.transaction(async trx => {
    // Serialize the first invitation even before the owner has a users row.
    const server = await trx('serverlist').where({ id: 1 }).forUpdate().first();
    if (!server) throw Error('Missing Arizona Swag seed');
    const current = await trx('users').where({ vkid: owner }).first();
    if (current?.accept) return false;
    const invite = { server: 1, access: 8, registration: 1, regtime: Math.floor(Date.now()/1000) + 86400 };
    if (current) await trx('users').where({ id: current.id }).update(invite);
    else await trx('users').insert({ ...invite, vkid: owner, note: '' });
    return true;
  });
}

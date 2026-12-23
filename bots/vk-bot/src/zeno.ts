import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { VK_CHAT_ADMINS } from './envs';
import { admins } from './database';
import vk from './bots/vk';
import { issueOwnerInvite } from './ownerInvite';

const owner = Number(process.env.OWNER_VK_ID);
if (!process.env.ZENO_LOCAL || !Number.isSafeInteger(owner) || owner <= 0) throw Error('Invalid local owner');

vk.client.updates.use(async (ctx, next) => {
  if (ctx.is(['message_new'])) {
    if (ctx.isOutbox || (ctx.peerId !== VK_CHAT_ADMINS && ctx.peerId !== owner)) return;
    if (ctx.senderId === owner && /^\/admreg\s+me$/i.test(ctx.text?.trim() ?? '')) {
      const issued = await issueOwnerInvite(admins, owner);
      await ctx.send(issued ? 'Регистрация разрешена на 24 часа. Откройте админку Zeno Tools.' : 'Вы уже зарегистрированы.');
      return;
    }
  } else if (ctx.is(['message_event'])) {
    if (ctx.peerId !== VK_CHAT_ADMINS && ctx.peerId !== owner) return;
  } else return;
  await next();
});
await vk.start();
writeFileSync(path.resolve('../../local/run/vk-ready'), String(process.pid));

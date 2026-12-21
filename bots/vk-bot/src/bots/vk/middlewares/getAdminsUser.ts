import { NextMiddleware } from 'middleware-io';
import { MessageContext } from 'vk-io';
import { MessageEventContext } from 'vk-io';
import adminsService from '~/services/admins.service';

export default async (ctx: MessageContext | MessageEventContext, next: NextMiddleware) => {
  const userId = 'senderId' in ctx ? ctx.senderId : ctx.userId;
  const adminUser = await adminsService.getAdminByVkIdAndActive(userId);
  if (adminUser) {
    ctx.userdata.adminUser = adminUser;
  }

  await next();
};

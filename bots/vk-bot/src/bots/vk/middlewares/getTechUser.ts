import { NextMiddleware } from 'middleware-io';
import { MessageContext } from 'vk-io';
import { MessageEventContext } from 'vk-io';
import techadminsService from '~/services/techadmins.service';

export default async (ctx: MessageContext | MessageEventContext, next: NextMiddleware) => {
  const userId = 'senderId' in ctx ? ctx.senderId : ctx.userId;
  ctx.userdata.techUser = await techadminsService.getTechAdminByVkID(userId);

  await next();
};

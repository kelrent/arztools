import { NextMiddleware } from 'middleware-io';
import { MessageContext } from 'vk-io';
import { MessageEventContext } from 'vk-io';
import leadersService from '~/services/leaders.service';

export default async (ctx: MessageContext | MessageEventContext, next: NextMiddleware) => {
  const userId = 'senderId' in ctx ? ctx.senderId : ctx.userId;
  const leaderUser = await leadersService.getProfileByVK(userId);
  if (leaderUser) {
    ctx.userdata.leaderUser = leaderUser;
  }

  await next();
};

import { NextMiddleware } from 'middleware-io';
import { MessageContext } from 'vk-io';
import { MessageEventContext } from 'vk-io';
import authService from '~/services/auth.service';

export default async (ctx: MessageContext | MessageEventContext, next: NextMiddleware) => {
  const userId = 'senderId' in ctx ? ctx.senderId : ctx.userId;
  const authUser = await authService.getUserByVkId(userId);
  if (authUser) {
    ctx.userdata.authUser = authUser;
  }

  await next();
};

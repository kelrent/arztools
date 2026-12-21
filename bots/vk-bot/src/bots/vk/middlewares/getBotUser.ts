import { NextMiddleware } from 'middleware-io';
import { MessageContext } from 'vk-io';
import { MessageEventContext } from 'vk-io';
import userService from '~/services/vkuser.service';

export default async (ctx: MessageContext | MessageEventContext, next: NextMiddleware) => {
  const userId = 'senderId' in ctx ? ctx.senderId : ctx.userId;
  const botUser = await userService.findUser(userId);
  if (botUser) {
    ctx.userdata.botUser = botUser;
  }

  await next();
};

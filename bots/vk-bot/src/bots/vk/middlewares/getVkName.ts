import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import { MessageEventContext } from 'vk-io';
import getFullNameById from '~/helpers/getFullNameById';

export default async (ctx: MessageContext | MessageEventContext, next: NextMiddleware) => {
  const userId = ctx instanceof MessageEventContext ? ctx.userId : ctx.senderId;
  const user = await getFullNameById(userId);
  ctx.userdata.userInfoVK = user.user;
  ctx.userdata.vkName = user.name;
  await next();
};

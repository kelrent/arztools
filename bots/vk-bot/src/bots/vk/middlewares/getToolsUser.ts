import { NextMiddleware } from 'middleware-io';
import { MessageContext } from 'vk-io';
import { MessageEventContext } from 'vk-io';
import toolsService from '~/services/tools.service';

export default async (ctx: MessageContext | MessageEventContext, next: NextMiddleware) => {
  if (!ctx.userdata.authUser) {
    return await next();
  }

  const toolsUser = await toolsService.getAuthById(Number(ctx.userdata.authUser?.id));
  if (toolsUser) {
    ctx.userdata.toolsUser = toolsUser;
  }

  await next();
};

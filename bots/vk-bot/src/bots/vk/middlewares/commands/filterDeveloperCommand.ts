import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import vk from '~/bots/vk';

export default async (ctx: MessageContext, next: NextMiddleware) => {
  if (ctx.userdata.cmd?.settings.devOnly && !vk.isDeveloper(ctx.senderId)) {
    return;
  }

  await next();
};

import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import sendVK from '~/structures/SendVK';

export default async (ctx: MessageContext, next: NextMiddleware) => {
  if (ctx.userdata.cmd?.settings.disabled) {
    return await sendVK.warn(ctx, `Команда "${ctx.userdata.cmdName}" временно не работает.`);
  }

  await next();
};

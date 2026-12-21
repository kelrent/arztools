import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import sendVK from '~/structures/SendVK';

export default async (ctx: MessageContext, next: NextMiddleware) => {
  if (ctx.userdata.cmd?.settings.canUseInDirect && !ctx.userdata.cmd?.settings.canUseInChats && ctx.peerId > 2_000_000_000) {
    return await sendVK.warn(ctx, 'Использовать команду можно только в личных сообщения!');
  }

  await next();
};

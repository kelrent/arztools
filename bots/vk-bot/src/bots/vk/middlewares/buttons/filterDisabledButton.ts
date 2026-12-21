import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import sendVK from '~/structures/SendVK';

export default async (ctx: MessageContext, next: NextMiddleware) => {
  if (ctx.userdata.button?.settings.disabled) {
    return await sendVK.warn(ctx, `Кнопка "${ctx.userdata.buttonName}" временно не работает.`);
  }

  await next();
};

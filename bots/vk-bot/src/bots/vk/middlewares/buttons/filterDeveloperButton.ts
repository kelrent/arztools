import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import sendVK from '~/structures/SendVK';
import vk from '~/bots/vk';

export default async (ctx: MessageContext, next: NextMiddleware) => {
  if (ctx.userdata.button?.settings.devOnly && !vk.isDeveloper(ctx.senderId)) {
    return await sendVK.warn(ctx, 'Вам недоступна данная команда для использования!');
  }

  await next();
};

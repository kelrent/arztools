import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import SendVK from '~/structures/SendVK';

export default async (ctx: MessageContext, next: NextMiddleware) => {
  if (ctx.userdata.button?.settings.isOnlyUserCreateButton && ctx.messagePayload['vkId'] !== ctx.senderId) {
    return await SendVK.warn(ctx, 'Данная кнопка работает только у пользователя, создавшего их.');
  }

  await next();
};

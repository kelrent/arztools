import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';

export default async (ctx: MessageContext, next: NextMiddleware) => {
  if (!ctx.text || ctx.senderId < 1 || ctx.isOutbox) {
    return;
  }

  if (Math.abs(Math.floor(Date.now() / 1000) - ctx.createdAt) > 2) {
    return;
  }

  ctx.text = ctx.text.replace(/^\[(club|public)\d+\|[^\]]+]\s+/, '');
  await next();
};

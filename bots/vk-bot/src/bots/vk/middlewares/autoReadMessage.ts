import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import vk from '~/bots/vk';

export default async (ctx: MessageContext, next: NextMiddleware) => {
  if (ctx.peerId < 2_000_000_000) {
    vk.client.api.messages.markAsRead({ peer_id: ctx.peerId });
  }

  await next();
};

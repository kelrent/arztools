import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import vk from '~/bots/vk';

export default async (ctx: MessageContext, next: NextMiddleware) => {
  const buttonName = ctx.messagePayload.command;
  const button = vk.getButton(buttonName);
  if (!button) {
    return;
  }

  ctx.userdata.buttonName = buttonName;
  ctx.userdata.button = button;
  await next();
};

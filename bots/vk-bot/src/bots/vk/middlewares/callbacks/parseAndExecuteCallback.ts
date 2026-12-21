import { MessageEventContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import vk from '~/bots/vk';

export default async (ctx: MessageEventContext, next: NextMiddleware) => {
  const payload = ctx.eventPayload?.payload || ctx.eventPayload;

  if (!payload || !payload.command) {
    await next();
    return;
  }

  const buttonName = payload.command;
  const button = vk.getButton(buttonName);

  if (!button) {
    return;
  }

  if (button.type !== 'callback') {
    return;
  }

  ctx.userdata.buttonName = buttonName;
  ctx.userdata.button = button;

  await next();
};

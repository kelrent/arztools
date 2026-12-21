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

  if (!button || button.type !== 'callback') {
    await next();
    return;
  }

  if (button.settings.isOnlyUserCreateButton && payload.vkId !== ctx.userId) {
    await vk.snackbar(ctx, '⚠️ Данная кнопка не для вас!');
    return;
  }

  await next();
};

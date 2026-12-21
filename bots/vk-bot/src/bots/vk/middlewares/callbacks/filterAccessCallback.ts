import { MessageEventContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import { checkTypeAccess, checkSpecialAccess, sendAccessError } from '../shared/accessCheckers';

export default async (ctx: MessageEventContext, next: NextMiddleware) => {
  const payload = ctx.eventPayload?.payload || ctx.eventPayload;

  if (!payload || !payload.command) {
    await next();
    return;
  }

  const button = ctx.userdata.button;

  if (!button || button.type !== 'callback') {
    await next();
    return;
  }

  if (button.settings.typeAccess === 'none') {
    return await next();
  }

  const { specialAccess } = button.settings;
  if (specialAccess) {
    const specialResult = checkSpecialAccess(ctx, specialAccess);
    if (specialResult.success) {
      return await next();
    }
  }

  const userData = {
    adminUser: ctx.userdata.adminUser,
    toolsUser: ctx.userdata.toolsUser,
    authUser: ctx.userdata.authUser,
    techUser: ctx.userdata.techUser,
    leaderUser: ctx.userdata.leaderUser,
    botUser: ctx.userdata.botUser
  };

  const typeAccess = button.settings.typeAccess;
  const access = Number(button.settings.access);

  const result = await checkTypeAccess(ctx, typeAccess, access, userData);

  if (!result.success) {
    return await sendAccessError(ctx, result.message!);
  }

  await next();
};

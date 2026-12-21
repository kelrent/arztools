import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import { VK_CHAT_USERS } from '~/envs';
import SendVK from '~/structures/SendVK';
import moderationService from '~/services/moderation.service';
import vk from '~/bots/vk';

export default async (ctx: MessageContext, next: NextMiddleware) => {
  const { cmd, adminUser, toolsUser, authUser, botUser, techUser, leaderUser } = ctx.userdata;
  const typeAccess = cmd?.settings.typeAccess || 'none';
  const access = cmd?.settings.access || 0;

  if (typeAccess === 'none') {
    return await next();
  }

  const { specialAccess } = cmd?.settings || {};
  if (specialAccess) {
    if (specialAccess.users && specialAccess.users.includes(ctx.senderId)) {
      return await next();
    }

    const techAccess = techUser?.access || 0;
    if (specialAccess.tech && techAccess >= specialAccess.tech) {
      return await next();
    }
  }

  switch (typeAccess) {
    case 'admins': {
      if (!adminUser) {
        return await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      }

      if (ctx.peerId === VK_CHAT_USERS && !vk.isDeveloper(ctx.senderId)) {
        return await SendVK.danger(ctx, 'Использование команд Arizona Admins в данной конференции запрещено');
      }

      if (adminUser.access >= access) {
        return await next();
      }

      return await SendVK.warn(ctx, `Ваш уровень доступа не позволяет использовать эту команду!`);
    }
    case 'tools': {
      if (!toolsUser) {
        return await SendVK.danger(ctx, 'Вы не пользователь Arizona Tools!');
      }

      if (toolsUser.level >= access) {
        return await next();
      }

      return await SendVK.danger(ctx, `Ваш игровой уровень не позволяет использовать эту команду!`);
    }
    case 'moderation': {
      if (botUser?.isModerator) {
        if (!moderationService.isChatAllowed(ctx.peerId)) {
          return await SendVK.danger(ctx, 'В этом чате вам недоступно это действие!');
        }

        return await next();
      }

      if (access !== moderationService.ACCESS_MODER_ONLY) {
        const adminAccess = adminUser?.access || 0;
        if (adminAccess >= access) {
          if (moderationService.isChatAllowed(ctx.peerId)) {
            return await SendVK.danger(ctx, 'Этот чат под контролем модераторов, вам недоступно это действие!');
          }

          return await next();
        }
      }

      return await SendVK.danger(ctx, 'Вам недоступно это действие!');
    }
    case 'auth': {
      if (!authUser) {
        return await SendVK.danger(ctx, 'Ваш аккаунт в Arizona Auth не найден!');
      }

      if (!authUser.password || !authUser.login || !authUser.ds_id) {
        return await SendVK.danger(ctx, 'Ваш аккаунт в Arizona Auth не настроен! Обратитесь в техническую поддержку!');
      }

      if (access > 1 && !authUser.is_staff) {
        return await SendVK.danger(ctx, 'Это действие доступно только разработчикам!');
      }

      return await next();
    }
    case 'tech': {
      if (!techUser || techUser.access <= 0) {
        return await SendVK.danger(ctx, 'Вы не являетесь тех. администратором!');
      }

      if (ctx.peerId === VK_CHAT_USERS && !vk.isDeveloper(ctx.senderId)) {
        return await SendVK.danger(ctx, 'Использование команд тех. раздела в данной конференции запрещено');
      }

      if (techUser.access >= access) {
        return await next();
      } else {
        return await SendVK.warn(ctx, `Недостаточно прав для использования данной команды! [${techUser.access}/${access}]`);
      }
    }
    case 'leaders': {
      if (!leaderUser) {
        return await SendVK.danger(ctx, 'Ваш аккаунт в Arizona Leaders не найден!');
      }

      if (leaderUser.remove) {
        return await SendVK.danger(ctx, 'Ваш аккаунт в Arizona Leaders деактивирован!');
      }

      return await next();
    }
    default:
      return await next();
  }
};

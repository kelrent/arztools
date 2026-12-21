import { MessageContext } from 'vk-io';
import { MessageEventContext } from 'vk-io';
import { VK_CHAT_USERS } from '~/envs';
import vk from '~/bots/vk';
import SendVK from '~/structures/SendVK';
import moderationService from '~/services/moderation.service';

export interface AccessCheckContext {
  adminUser?: any;
  toolsUser?: any;
  authUser?: any;
  techUser?: any;
  leaderUser?: any;
  botUser?: any;
}

export interface AccessCheckResult {
  success: boolean;
  message?: string;
}

export function checkSpecialAccess(ctx: MessageContext | MessageEventContext, specialAccess?: { users?: number[]; tech?: number }): AccessCheckResult {
  if (!specialAccess) {
    return { success: true };
  }

  const senderId = ctx instanceof MessageEventContext ? ctx.userId : ctx.senderId;

  if (specialAccess.users && specialAccess.users.includes(senderId)) {
    return { success: true };
  }

  const techAccess = ctx.userdata.techUser?.access || 0;
  if (specialAccess.tech && techAccess >= specialAccess.tech) {
    return { success: true };
  }

  return { success: false };
}

export async function checkTypeAccess(ctx: MessageContext | MessageEventContext, typeAccess: string, access: number, userData: AccessCheckContext): Promise<AccessCheckResult> {
  const { adminUser, toolsUser, authUser, techUser, leaderUser, botUser } = userData;
  const peerId = ctx.peerId;

  if (typeAccess === 'none') {
    return { success: true };
  }

  switch (typeAccess) {
    case 'admins': {
      if (!adminUser) {
        return {
          success: false,
          message: 'Вы не являетесь администратором!'
        };
      }

      if (peerId === VK_CHAT_USERS && !vk.isDeveloper(ctx.senderId)) {
        return {
          success: false,
          message: 'Использование команд Arizona Admins в данной конференции запрещено'
        };
      }

      if (adminUser.access >= access) {
        return { success: true };
      }

      return {
        success: false,
        message: 'Ваш уровень доступа не позволяет использовать эту команду!'
      };
    }

    case 'tools': {
      if (!toolsUser) {
        return {
          success: false,
          message: 'Вы не пользователь Arizona Tools!'
        };
      }

      if (toolsUser.level >= access) {
        return { success: true };
      }

      return {
        success: false,
        message: 'Ваш игровой уровень не позволяет использовать эту команду!'
      };
    }

    case 'moderation': {
      if (botUser?.isModerator) {
        if (!moderationService.isChatAllowed(peerId)) {
          return {
            success: false,
            message: 'В этом чате вам недоступно это действие!'
          };
        }

        return { success: true };
      }

      if (access !== moderationService.ACCESS_MODER_ONLY) {
        const adminAccess = adminUser?.access || 0;
        if (adminAccess >= access) {
          if (moderationService.isChatAllowed(peerId)) {
            return {
              success: false,
              message: 'Этот чат под контролем модераторов, вам недоступно это действие!'
            };
          }

          return { success: true };
        }
      }

      return {
        success: false,
        message: 'Вам недоступно это действие!'
      };
    }

    case 'auth': {
      if (!authUser) {
        return {
          success: false,
          message: 'Ваш аккаунт в Arizona Auth не найден!'
        };
      }

      if (!authUser.password || !authUser.login || !authUser.ds_id) {
        return {
          success: false,
          message: 'Ваш аккаунт в Arizona Auth не настроен! Обратитесь в техническую поддержку!'
        };
      }

      if (access > 1 && !authUser.is_staff) {
        return {
          success: false,
          message: 'Это действие доступно только разработчикам!'
        };
      }

      return { success: true };
    }

    case 'tech': {
      if (!techUser || techUser.access <= 0) {
        return {
          success: false,
          message: 'Вы не являетесь тех. администратором!'
        };
      }

      if (peerId === VK_CHAT_USERS && !vk.isDeveloper(ctx.senderId)) {
        return {
          success: false,
          message: 'Использование команд тех. раздела в данной конференции запрещено'
        };
      }

      if (techUser.access >= access) {
        return { success: true };
      } else {
        return {
          success: false,
          message: `Недостаточно прав для использования данной команды! [${techUser.access}/${access}]`
        };
      }
    }

    case 'leaders': {
      if (!leaderUser) {
        return {
          success: false,
          message: 'Ваш аккаунт в Arizona Leaders не найден!'
        };
      }

      if (leaderUser.remove) {
        return {
          success: false,
          message: 'Ваш аккаунт в Arizona Leaders деактивирован!'
        };
      }

      return { success: true };
    }

    default:
      return { success: true };
  }
}

export async function sendAccessError(ctx: MessageContext | MessageEventContext, message: string): Promise<void> {
  if (ctx instanceof MessageEventContext) {
    await vk.snackbar(ctx, `❌ ${message}`);
  } else {
    await SendVK.danger(ctx, message);
  }
}

import { ModeratorAction } from '@generated/prisma';
import { VK_CHAT_ADMINS, VK_CHAT_GOSDUMA, VK_CHAT_PARLAMENT, VK_CHAT_USERS } from '~/envs';
import BaseService from '~/structures/BaseService';

class ModerationService extends BaseService {
  public ACCESS_MODER_ONLY = 0;

  public limitModeratorActionsPerDay: Record<ModeratorAction, number> = {
    KICK: 15,
    INVITE: 15,
    MUTE: 15,
    UNMUTE: 0,
    MSGDEL: 100,
    PINMSG: 3,
    UNPINMSG: 0,
    ADDLINK: 0,
    DELLINK: 0,
    AFKKICK: 5
  };

  public allowedModeratorsChats = [VK_CHAT_USERS, VK_CHAT_PARLAMENT, VK_CHAT_GOSDUMA, VK_CHAT_ADMINS];

  async findAllModerators() {
    return this.prisma.usersVK.findMany({ where: { isModerator: true } });
  }

  async makeModerator(vkId: number) {
    return this.prisma.usersVK.update({
      where: { vkId },
      data: { isModerator: true }
    });
  }

  async fireModerator(vkId: number) {
    return this.prisma.usersVK.update({
      where: { vkId },
      data: { isModerator: false }
    });
  }

  async logModerationAction(action: ModeratorAction, moderatorId: number, chatId: number, userId?: number, content?: string) {
    return this.prisma.moderationLog.create({
      data: { action, moderatorId, chatId, userId, content }
    });
  }

  async getTodayModerationActions(action: ModeratorAction, moderatorId: number) {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    return this.prisma.moderationLog.count({
      where: {
        moderatorId,
        action,
        dateTime: {
          gte: todayStart,
          lte: todayEnd
        }
      }
    });
  }

  async hasLimitOf(moderatorId: number, action: ModeratorAction) {
    const count = await this.getTodayModerationActions(action, moderatorId);
    const limit = this.limitModeratorActionsPerDay[action];
    return limit !== 0 && count >= limit;
  }

  isChatAllowed(chatId: number) {
    return this.allowedModeratorsChats.includes(chatId);
  }
}

export default new ModerationService();

import logger from '~/logger';
import { ECONOMIC_CONFIG } from '~/constants';
import BaseService from '~/structures/BaseService';
import { Discord } from '@generated/prisma';

class UserServices extends BaseService {
  /**
   * Retrieves a user by their ID.
   * @param {string} id - The user ID.
   */
  async getUserByID(id: string) {
    return this.prisma.discord.findFirst({ where: { id } });
  }

  /**
   * Retrieves or creates a user.
   * @param {Object} params - The parameters for the user.
   * @param {string} params.discordId - The Discord user ID.
   * @param {string} params.discordTag - The Discord username.
   */
  async getUser({ discordId, discordTag }: { discordId: string; discordTag: string }) {
    return await this.prisma.discord.upsert({
      where: { id: discordId },
      create: {
        id: discordId,
        username: discordTag
      },
      update: {
        username: discordTag
      }
    });
  }

  /**
   * Retrieves or creates a user and associates them with multiple guilds.
   * @param {Object} params - The parameters for the user.
   * @param {string} params.discordId - The Discord user ID.
   * @param {string} params.discordTag - The Discord username.
   */
  async getUserGuilds({ discordId, discordTag }: { discordId: string; discordTag: string }) {
    return this.prisma.discord.upsert({
      where: { id: discordId },
      create: {
        id: discordId,
        username: discordTag
      },
      update: {
        username: discordTag
      },
      select: {
        id: true,
        username: true
      }
    });
  }

  /**
   *  Retrieves a user by their Discord ID and guild ID.
   * @param discordId - The Discord user ID.
   * @param guildId - The guild ID.
   * @param coins - The coins to add.
   * @returns
   */
  async addCoins(discordId: string, guildId: string, coins: number) {
    return this.prisma.discord.update({
      where: { id: discordId },
      data: {
        messageBalls: {
          increment: coins
        }
      }
    });
  }

  async saveTimeVoiceActivity(userId: string, username: string, time: number) {
    try {
      return await this.prisma.discord.upsert({
        where: {
          id: userId
        },
        update: {
          total: {
            increment: time
          },
          lastSession: time,
          lastConnection: new Date(),
          voiceBalls: {
            increment: Number((time / 60) * ECONOMIC_CONFIG.defaultVoice * (ECONOMIC_CONFIG.isX ? ECONOMIC_CONFIG.XVoice : 1))
          }
        },
        create: {
          id: userId,
          username,
          total: time,
          lastSession: time
        }
      });
    } catch (err) {
      logger.error(`ID пользователя: ${userId}`);
      logger.error(err);
      return null;
    }
  }

  async getUsers() {
    return this.prisma.discord.findMany();
  }

  async getUsersCount() {
    return this.prisma.discord.count();
  }

  async updateAuthId(discordId: string, authId: number | null) {
    return this.prisma.discord.update({
      where: { id: discordId },
      data: {
        authId
      }
    });
  }

  async getTop(type: keyof Discord, userId: string): Promise<number | null> {
    const user = await this.prisma.discord.findUnique({
      where: { id: userId },
      select: { [type]: true }
    });

    if (!user) return null;

    return this.prisma.discord.count({
      where: {
        [type]: { gte: user[type] }
      }
    });
  }

  async getAllTop(value: number): Promise<number> {
    return this.prisma.discord
      .count({
        where: {
          OR: [{ messageBalls: { gt: value } }, { voiceBalls: { gt: value } }]
        }
      })
      .then((result) => result + 1);
  }

  async getTopLists(type: 'messages' | 'voice' | 'all', offset: number) {
    const typeinfo = {
      messages: 'messageBalls',
      voice: 'voiceBalls'
    };

    const orderByField = type === 'all' ? undefined : { [typeinfo[type]]: 'desc' };

    const results = await this.prisma.discord.findMany({
      select: {
        id: true,
        username: true,
        voiceBalls: true,
        total: true,
        lastConnection: true,
        lastSession: true,
        messageBalls: true
      },
      orderBy: orderByField,
      skip: offset,
      take: 10
    });

    return results
      .map((user) => ({
        ...user,
        totalBalls: user.messageBalls + user.voiceBalls
      }))
      .sort((a, b) => (type === 'all' ? b.totalBalls - a.totalBalls : 0));
  }
}

export default new UserServices();

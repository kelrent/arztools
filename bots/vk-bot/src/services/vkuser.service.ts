import BaseService from '~/structures/BaseService';

class VkUserService extends BaseService {
  /**
   * Найти пользователя по VK ID
   */
  async findUser(vkId: number) {
    return this.prisma.usersVK.findUnique({ where: { vkId } });
  }

  /**
   * Является ли пользователь модератором
   */
  async isModerator(vkId: number) {
    const user = await this.findUser(vkId);
    return user?.isModerator ?? false;
  }

  /**
   * Получение или создание пользователя
   */
  async createUser(vkId: number, activity: { last: number; count: number }) {
    return this.prisma.usersVK.create({
      data: {
        vkId,
        lastMessage: new Date(activity.last),
        score: activity.count
      }
    });
  }

  /**
   * Необходимое количество баллов для получения значка
   */
  public countNeed = 300;

  /**
   * Количество баллов выдаваемое за 1 минуту общения
   */
  public countPerMin = 2;

  /**
   * Получение активности пользователя
   */
  async getUserActivity(vkId: number) {
    const user = await this.prisma.usersVK.findUnique({
      where: { vkId }
    });
    return user ? user : null;
  }

  /**
   * Обновление активности пользователя
   */
  async updateUserActivity(vkId: number, activity: { last: number; count: number }) {
    return this.prisma.usersVK.update({
      where: { vkId },
      data: {
        lastMessage: new Date(activity.last),
        score: activity.count
      }
    });
  }

  /**
   * Обновление статуса получение значка (received)
   */
  async updateUserActivityReceived(vkId: number, isBadgeReceived: boolean) {
    return this.prisma.usersVK.update({
      where: { vkId },
      data: {
        isBadgeReceived
      }
    });
  }

  /**
   * Обновление активности пользователя (count)
   */
  async updateUserActivityCount(vkId: number, score: number) {
    return this.prisma.usersVK.update({
      where: { vkId },
      data: {
        score
      }
    });
  }

  /**
   * Получение активности пользователей
   */
  async getActivityUsers() {
    return this.prisma.usersVK.findMany({
      orderBy: {
        score: 'desc'
      }
    });
  }
}

export default new VkUserService();

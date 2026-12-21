import BaseService from '~/structures/BaseService';

class LoggerService extends BaseService {
  async getConfig(id: string) {
    return this.prisma.guild.findUnique({
      where: { id },
      select: {
        id: true,
        loggerConfig: {
          select: {
            enabled: true,
            events: {
              select: {
                id: true,
                loggerId: true,
                eventType: true,
                enabled: true,
                channels: true
              }
            }
          }
        }
      }
    });
  }
}

export default new LoggerService();

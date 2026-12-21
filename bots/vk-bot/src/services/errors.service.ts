import BaseService from '~/structures/BaseService';

class ErrorsService extends BaseService {
  async createError({ authorId, errorInfo, debugInfo, chatId }: { authorId?: number; errorInfo?: string; debugInfo: string; chatId?: number }) {
    return this.prisma.errors.create({
      data: {
        errorInfo: JSON.parse(errorInfo || '{}'),
        debugInfo: JSON.parse(debugInfo || '{}'),
        chatId,
        authorId,
        createdAt: new Date()
      }
    });
  }

  async getErrorsById(id: string) {
    return this.prisma.errors.findFirst({ where: { id } });
  }
}

export default new ErrorsService();

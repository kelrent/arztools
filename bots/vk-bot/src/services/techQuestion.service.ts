import BaseService from '~/structures/BaseService';
import safeJsonParse from '~/helpers/safeJsonParse';
import logger from '~/logger';

class TechQuestionService extends BaseService {
  async create(data: { text: string; server: number; quested: string; nickname: string | null }) {
    // Валидация nickname - убеждаемся что это корректный JSON
    let validatedNickname = data.nickname;
    if (validatedNickname !== null) {
      // Используем safeJsonParse для проверки валидности
      const parsed = safeJsonParse(validatedNickname, null);
      if (parsed === null) {
        logger.warn('Некорректный JSON в nickname, исправляем:', validatedNickname);
        validatedNickname = '[]';
      }
    }

    return this.prisma.techQuestions.create({
      data: {
        ...data,
        nickname: validatedNickname
      }
    });
  }

  async getCount(server: number) {
    return this.prisma.techQuestions.count({ where: { server, isClosed: false } });
  }

  async getTechById(id: number) {
    return this.prisma.techQuestions.findUnique({ where: { id } });
  }

  async updateTechById(id: number, data: { isChecked?: boolean; isClosed: boolean; closedId: number; closedText: string | null }) {
    return this.prisma.techQuestions.update({ where: { id }, data: { ...data, closedAt: new Date() } });
  }

  async getHasNotClosed(server: number) {
    return this.prisma.techQuestions.findMany({ where: { server, isClosed: false } });
  }

  async getGroupedCountClosedTech(server: number, period: Date) {
    return this.prisma.techQuestions.groupBy({
      by: ['closedId'],
      where: {
        server,
        closedAt: { gt: period }
      },
      _count: { closedId: true },
      orderBy: { _count: { closedId: 'desc' } }
    });
  }

  async getTotalCount(server: number, action: 'all' | 'closed' | 'open') {
    return this.prisma.techQuestions.count({
      where: { server, isClosed: action === 'closed' ? true : action === 'open' ? false : undefined }
    });
  }
}

export default new TechQuestionService();

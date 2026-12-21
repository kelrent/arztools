import BaseService from '~/structures/BaseService';

class RecordsService extends BaseService {
  public async getRecords() {
    return this.prisma.records.findFirst({
      orderBy: {
        createdAt: 'desc'
      }
    });
  }

  public async createRecord(count: number) {
    return this.prisma.records.create({
      data: {
        count
      }
    });
  }
}

export default new RecordsService();

import BaseService from '~/structures/BaseService';

class LinksService extends BaseService {
  async getLinks(urls: string[]) {
    return this.prisma.links.findMany({
      where: {
        link: {
          in: urls
        }
      }
    });
  }

  async createLink(url: string) {
    return this.prisma.links.create({ data: { link: url } });
  }

  async getLinksConfig() {
    return this.prisma.links.findMany();
  }
}

export default new LinksService();

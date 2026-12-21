import BaseService from '~/structures/BaseService';

class ForumService extends BaseService {
  async getForum() {
    return this.prisma.forum.findMany({
      select: {
        id: true,
        type: true,
        name: true,
        number: true,
        mainUrl: true,
        techUrl: true,
        techName: true,
        forumSections: {
          select: {
            id: true,
            name: true,
            url: true
          }
        }
      }
    });
  }

  async getAliases() {
    return this.prisma.forumAliases.findMany();
  }

  async getForums() {
    return this.prisma.forum.findMany();
  }

  async getSectionById(sectionId: number) {
    return this.prisma.forumSections.findFirst({
      where: {
        id: sectionId
      },
      select: {
        id: true,
        name: true,
        url: true,
        forumId: true,
        forum: {
          select: {
            id: true,
            type: true,
            name: true,
            number: true,
            mainUrl: true,
            techUrl: true,
            techName: true
          }
        }
      }
    });
  }

  async getSectionsByForumId(forumId: number) {
    const result = await this.prisma.forum.findMany({
      where: {
        forumSections: {
          some: {
            forumId
          }
        }
      },
      select: {
        id: true,
        type: true,
        name: true,
        number: true,
        mainUrl: true,
        techUrl: true,
        techName: true,
        forumSections: {
          select: {
            id: true,
            name: true,
            url: true
          }
        }
      },
      orderBy: {
        id: 'desc'
      }
    });

    if (result.length === 0) {
      return null;
    }

    const { id, type, name, number, mainUrl, techUrl, techName } = result[0];

    const forumSections = result.flatMap((forum) => forum.forumSections).sort((a, b) => a.id - b.id);

    return {
      id,
      type,
      name,
      number,
      mainUrl,
      techUrl,
      techName,
      forumSections
    };
  }

  async getForumById(forumId: number) {
    return this.prisma.forum.findFirst({
      where: {
        id: forumId
      }
    });
  }

  async createSection(data: { name: string; url: string; forumId: number }) {
    return this.prisma.forumSections.create({
      data
    });
  }

  async createForum(data: { name: string; number: number; mainUrl: string; techUrl: string; techName: string; type: 'samp' | 'mobile' | 'crmp' }) {
    return this.prisma.forum.create({
      data
    });
  }

  async updateForum(id: number, action: 'type' | 'number' | 'name' | 'mainUrl' | 'techUrl' | 'techName', value: number | string) {
    return this.prisma.forum.update({
      where: {
        id
      },
      data: {
        [action]: value
      }
    });
  }

  async updateSection(id: number, action: 'name' | 'forumId' | 'url', value: string | number) {
    return this.prisma.forumSections.update({
      where: {
        id
      },
      data: {
        [action]: value
      }
    });
  }
}

export default new ForumService();

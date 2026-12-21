import { ITechAdmin, TechAdmin, TechAdminLabels } from '~/types/tech.types';
import { Project } from '@generated/prisma';
import BaseService from '~/structures/BaseService';

class TechAdminsService extends BaseService {
  public BOT_EMAIL = 'techbot@arizona-tools.iam.gserviceaccount.com';

  async getTechAdminByVkID(vkId: number) {
    return this.prisma.techAdmins.findUnique({
      where: {
        vkId
      }
    });
  }

  async updateAdminByVkID(vkId: number, data: Partial<ITechAdmin>) {
    data.updatedAt = new Date();

    return this.prisma.techAdmins.update({
      where: {
        vkId
      },
      data
    });
  }

  async createAdmin(data: { vkId: number; nickname: string; server: number; access: TechAdmin }) {
    return this.prisma.techAdmins.create({
      data: {
        vkId: data.vkId,
        nickname: data.nickname,
        server: data.server,
        post: TechAdminLabels[data.access],
        access: data.access
      }
    });
  }

  async getTechAdmins(serverId?: number) {
    return this.prisma.techAdmins.findMany({
      where: {
        ...(serverId ? { server: serverId } : undefined),
        access: {
          gte: 1
        }
      },
      orderBy: [{ server: 'asc' }, { access: 'desc' }]
    });
  }

  async getTechAdminsByAccess(...access: number[]) {
    return this.prisma.techAdmins.findMany({
      where: { access: { in: access } },
      orderBy: { server: 'asc' }
    });
  }

  async getAdminByNickname(nickname: string) {
    return this.prisma.techAdmins.findUnique({ where: { nickname } });
  }

  async getAllConferences() {
    return this.prisma.techConferences.findMany();
  }

  async getConferences(access: number, project: Project) {
    return this.prisma.techConferences
      .findMany({
        where: {
          OR: [{ type: project }, { type: 'ALL' }]
        }
      })
      .then((result) =>
        result.filter((conf) => {
          if (access <= 0) {
            return true;
          }

          return access === 9 || conf.access.includes(access);
        })
      );
  }

  async getAdminByDiscordID(discordId: string) {
    return this.prisma.techAdmins.findUnique({
      where: { discordId }
    });
  }

  async getAdminByEmail(email: string) {
    return this.prisma.techAdmins.findUnique({
      where: { email }
    });
  }

  async updateDiscordId(id: number, discordId: string | null) {
    return this.prisma.techAdmins.update({
      where: { id },
      data: {
        discordId
      }
    });
  }

  async updateEmail(id: number, email: string | null) {
    return this.prisma.techAdmins.update({
      where: { id },
      data: {
        email
      }
    });
  }

  async findSheetBySheetID(sheetId: string) {
    return this.prisma.techSheets.findUnique({
      where: { sheetId }
    });
  }

  async findSheetByServerID(serverId: number) {
    return this.prisma.techSheets.findFirst({
      where: { server: serverId }
    });
  }

  async findSheets() {
    return this.prisma.techSheets.findMany();
  }

  async getAdminsEmails() {
    return this.prisma.techAdmins.findMany({
      where: {
        email: { not: null },
        access: {
          gte: 1,
          lte: 9
        }
      }
    });
  }
}

export default new TechAdminsService();

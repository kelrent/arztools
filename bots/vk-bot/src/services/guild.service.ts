import BaseService from '~/structures/BaseService';

class GuildService extends BaseService {
  /**
   * Retrieves a list of all active guilds.
   */
  async getActiveGuilds() {
    return this.prisma.guild.findMany({
      select: {
        id: true,
        name: true
      }
    });
  }

  /**
   * Initializes a list of guilds in the database.
   * @param {Array<{ id: string, name: string }>} guilds - An array of guild objects containing ID and name.
   */
  async initGuilds(guilds: { id: string; name: string }[]) {
    return this.prisma.guild.initGuilds(guilds);
  }

  /**
   * Checks if a guild is active.
   * @param {string} id - The guild ID.
   */
  async isActiveGuild(id: string) {
    return this.prisma.guild
      .findUnique({
        where: { id },
        select: { id: true }
      })
      .then((res) => !!res?.id);
  }
}
export default new GuildService();

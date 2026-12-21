import { admins, auth, prisma, tools, leaders, redis } from '~/database';

class BaseService {
  protected prisma: typeof prisma;
  protected auth: typeof auth;
  protected admins: typeof admins;
  protected tools: typeof tools;
  protected leaders: typeof leaders;
  protected redis: typeof redis;

  constructor() {
    this.prisma = prisma;
    this.auth = auth;
    this.admins = admins;
    this.tools = tools;
    this.leaders = leaders;
    this.redis = redis;
  }
}

export default BaseService;

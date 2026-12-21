import { LogsParserClient } from './LogsParserClient';
import { HttpClient } from './HttpClient';
import { HtmlParser } from '../parsers/HtmlParser';
import { LogParser } from '../parsers/LogParser';
import { TypeDetector } from '../parsers/TypeDetector';
import { RetryService } from '../services/RetryService';
import { CacheManager } from '../services/CacheManager';
import { RequestLogger } from '../services/RequestLogger';
import { LogValidator } from '../validators/LogValidator';
import { HtmlValidator } from '../validators/HtmlValidator';
import { ServerResolver } from '../utils/server-resolver';
import { ProjectType } from '../types';
import { PARSER_POOL_SIZE } from '../constants';

interface PoolEntry {
  client: LogsParserClient;
  inUse: boolean;
  project: ProjectType;
}

export class ParserPool {
  private static instance: ParserPool;
  private pools: Map<ProjectType, PoolEntry[]> = new Map();
  private sharedServices: {
    retryService: RetryService;
    cacheManager: CacheManager;
    requestLogger: RequestLogger;
    logValidator: LogValidator;
    htmlValidator: HtmlValidator;
  };

  private constructor() {
    this.sharedServices = {
      retryService: new RetryService(),
      cacheManager: new CacheManager(),
      requestLogger: new RequestLogger({ enableFileLogging: true }),
      logValidator: new LogValidator(),
      htmlValidator: new HtmlValidator()
    };
  }

  static getInstance(): ParserPool {
    if (!ParserPool.instance) {
      ParserPool.instance = new ParserPool();
    }

    return ParserPool.instance;
  }

  getClient(serverNumber: number): LogsParserClient {
    const project = ServerResolver.getProjectByServer(serverNumber);
    const pool = this.getOrCreatePool(project);

    const availableEntry = pool.find((entry) => !entry.inUse);

    if (availableEntry) {
      availableEntry.inUse = true;
      return availableEntry.client;
    }

    return this.createClient(serverNumber);
  }

  releaseClient(client: LogsParserClient): void {
    for (const [, pool] of this.pools) {
      const entry = pool.find((e) => e.client === client);
      if (entry) {
        entry.inUse = false;
        return;
      }
    }
  }

  private getOrCreatePool(project: ProjectType): PoolEntry[] {
    let pool = this.pools.get(project);

    if (!pool) {
      pool = [];
      this.pools.set(project, pool);

      for (let i = 0; i < PARSER_POOL_SIZE; i++) {
        const serverNumber = this.getDefaultServerNumber(project);
        const client = this.createClient(serverNumber);
        pool.push({
          client,
          inUse: false,
          project
        });
      }
    }

    return pool;
  }

  private createClient(serverNumber: number): LogsParserClient {
    const logsUrl = ServerResolver.resolveLogsUrl(serverNumber);
    const cookie = ServerResolver.resolveCookie(serverNumber);

    const httpClient = new HttpClient(
      {
        baseURL: logsUrl,
        cookie
      },
      this.sharedServices.requestLogger
    );

    const htmlParser = new HtmlParser();
    const typeDetector = new TypeDetector();
    const logParser = new LogParser(typeDetector, htmlParser);

    return new LogsParserClient(
      httpClient,
      htmlParser,
      logParser,
      typeDetector,
      this.sharedServices.retryService,
      this.sharedServices.cacheManager,
      this.sharedServices.logValidator,
      this.sharedServices.htmlValidator
    );
  }

  private getDefaultServerNumber(project: ProjectType): number {
    switch (project) {
      case 'Rodina RP':
        return 500;
      case 'Arizona RP':
      default:
        return 1;
    }
  }

  getStats(): Record<string, any> {
    const stats: Record<string, any> = {};

    for (const [project, pool] of this.pools) {
      const inUse = pool.filter((e) => e.inUse).length;
      const total = pool.length;

      stats[project] = {
        total,
        inUse,
        available: total - inUse
      };
    }

    return stats;
  }

  clear(): void {
    this.pools.clear();
  }
}

export function createLogsParser(serverNumber: number): LogsParserClient {
  return ParserPool.getInstance().getClient(serverNumber);
}

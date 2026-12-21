import logger from '~/logger';
import serversService from '~/services/servers.service';
import { ProjectType, ServerInfo } from '../types';
import { RODINA_SERVER_OFFSET, SERVER_NUMBER_NORMALIZATION } from '../constants';
import { LOGS_ARIZONA_COOKIE, LOGS_RODINA_COOKIE } from './cookie-loader';

export class ServerResolver {
  private static serversCache: Map<number, ServerInfo> = new Map();
  private static initialized = false;

  static readonly BASE_ARIZONA_URL = 'https://arizonarp.logsparser.info';
  static readonly BASE_RODINA_URL = 'https://rodina.logsparser.info';

  static async init(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      const servers = await serversService.getAllServers();

      for (const server of servers) {
        const serverInfo: ServerInfo = {
          number: server.number,
          project: server.project as ProjectType,
          logsUrl: this.getLogsUrlByProject(server.project as ProjectType),
          cookie: this.getCookieByProject(server.project as ProjectType)
        };

        this.serversCache.set(server.number, serverInfo);
      }

      this.initialized = true;
    } catch (error) {
      logger.error('Ошибка инициализации:', error);
      throw error;
    }
  }

  static getProjectByServer(serverNumber: number): ProjectType {
    const normalizedServer = this.normalizeServerNumber(serverNumber);
    const serverInfo = this.serversCache.get(normalizedServer);

    if (serverInfo) {
      return serverInfo.project;
    }

    if (serverNumber >= 500 && serverNumber < 700) {
      return 'Rodina RP';
    }

    return 'Arizona RP';
  }

  static resolveLogsUrl(serverNumber: number): string {
    const normalizedServer = this.normalizeServerNumber(serverNumber);
    const serverInfo = this.serversCache.get(normalizedServer);

    if (serverInfo) {
      return serverInfo.logsUrl;
    }

    return serverNumber >= 500 ? this.BASE_RODINA_URL : this.BASE_ARIZONA_URL;
  }

  static resolveCookie(serverNumber: number): string {
    const normalizedServer = this.normalizeServerNumber(serverNumber);
    const serverInfo = this.serversCache.get(normalizedServer);

    if (serverInfo) {
      return serverInfo.cookie;
    }

    return serverNumber >= 500 ? LOGS_RODINA_COOKIE : LOGS_ARIZONA_COOKIE;
  }

  static normalizeServerNumber(serverNumber: number): number {
    if (serverNumber === SERVER_NUMBER_NORMALIZATION.VICE_CITY_ALIAS) {
      return SERVER_NUMBER_NORMALIZATION.VICE_CITY_NORMALIZED;
    }

    if (serverNumber >= 500 && serverNumber < 700) {
      return serverNumber;
    }

    return serverNumber;
  }

  static normalizeServerForApi(serverNumber: number): number {
    if (serverNumber === SERVER_NUMBER_NORMALIZATION.VICE_CITY_ALIAS) {
      return SERVER_NUMBER_NORMALIZATION.VICE_CITY_NORMALIZED;
    }

    if (serverNumber >= 500 && serverNumber < 700) {
      return serverNumber - RODINA_SERVER_OFFSET;
    }

    return serverNumber;
  }

  static getServerInfo(serverNumber: number): ServerInfo | undefined {
    const normalizedServer = this.normalizeServerNumber(serverNumber);
    return this.serversCache.get(normalizedServer);
  }

  private static getLogsUrlByProject(project: ProjectType): string {
    switch (project) {
      case 'Rodina RP':
        return this.BASE_RODINA_URL;
      case 'Arizona RP':
      default:
        return this.BASE_ARIZONA_URL;
    }
  }

  private static getCookieByProject(project: ProjectType): string {
    switch (project) {
      case 'Rodina RP':
        return LOGS_RODINA_COOKIE;
      case 'Arizona RP':
      default:
        return LOGS_ARIZONA_COOKIE;
    }
  }
}

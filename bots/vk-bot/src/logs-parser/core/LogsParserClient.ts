import fs from 'fs';
import path from 'path';
import logger from '~/logger';
import getOrCreatePath from '~/helpers/getOrCreatePath';
import { LogsGetParams, LogsGetResponse, LogEntry, LogData, ProgressCallback } from '../types';
import { HttpClient } from './HttpClient';
import { HtmlParser } from '../parsers/HtmlParser';
import { LogParser } from '../parsers/LogParser';
import { TypeDetector } from '../parsers/TypeDetector';
import { RetryService } from '../services/RetryService';
import { CacheManager } from '../services/CacheManager';
import { LogValidator } from '../validators/LogValidator';
import { HtmlValidator } from '../validators/HtmlValidator';
import { ServerResolver } from '../utils/server-resolver';
import { DEFAULT_PAGE_DELAY } from '../constants';
import AbortService from '~/services/abort.service';

export class LogsParserClient {
  constructor(
    private httpClient: HttpClient,
    private htmlParser: HtmlParser,
    private logParser: LogParser,
    private typeDetector: TypeDetector,
    private retryService: RetryService,
    private cacheManager: CacheManager,
    private logValidator: LogValidator,
    private htmlValidator: HtmlValidator
  ) { }

  async getLogs(
    params: LogsGetParams,
    callbacks?: {
      onProgress?: ProgressCallback;
    }
  ): Promise<LogsGetResponse> {
    const {
      // ip,
      // max_period,
      // min_period,
      player,
      // server,
      // sort,
      // type,
      count,
      skip_type,
      // limit,
      page,
      auto_next_page = true,
      abortKey
    } = params;

    let abortController: AbortController | undefined;

    if (abortKey) {
      abortController = AbortService.createOperation(abortKey);
    }

    const normalizedParams = this.normalizeParams(params);
    let skipTypeArray = skip_type ? (Array.isArray(skip_type) ? skip_type : [skip_type]) : undefined;

    const cacheKey = this.cacheManager.generateCacheKey(normalizedParams);
    const cachedResult = await this.cacheManager.get(cacheKey);
    if (cachedResult) {
      if (cachedResult.logs.length > 0 || cachedResult.player) {
        return cachedResult;
      } else {
        await this.cacheManager.invalidate(cacheKey);
      }
    }

    let currentPage = page ?? 1;
    let maxPage = 1;
    let playerData: LogData | null = null;
    const logs: LogEntry[] = [];

    try {
      while (currentPage <= maxPage) {
        if (abortController?.signal.aborted) {
          throw new Error('Операция отменена');
        }

        const queryParams = this.buildQueryParams({
          ...normalizedParams,
          page: currentPage
        });

        const html = await this.fetchPageWithRetry(queryParams, abortController?.signal);

        if (process.env.NODE_ENV === 'development') {
          try {
            const dir = getOrCreatePath('debug/logs-parser');
            const fileName = `logs-page-${currentPage}-${Date.now()}.html`;
            fs.writeFileSync(path.join(dir, fileName), html, 'utf8');
          } catch { }
        }

        const validation = this.htmlValidator.validate(html);
        if (!validation.valid) {
          logger.warn('HTML валидация не пройдена:', validation.errors);
          break;
        }

        const pageData = this.parsePage(html);
        maxPage = pageData.maxPage;

        if (callbacks?.onProgress) {
          callbacks.onProgress(currentPage, maxPage);
        }

        for (const log of pageData.logs) {
          if (!this.logValidator.matchesTypeFilter(log, skipTypeArray)) {
            continue;
          }

          if (!playerData && player && log.data.length > 0) {
            const foundPlayer = log.data.find((v) => [v.nickname, v.parsed_data.uid].includes(String(player)));
            if (foundPlayer) {
              playerData = foundPlayer;
            }
          }

          logs.push(log);

          if (count && logs.length >= count) {
            currentPage = maxPage + 1;
            break;
          }
        }

        if (!auto_next_page || (count && logs.length >= count)) {
          break;
        }

        currentPage++;

        if (currentPage <= maxPage) {
          await this.delay(DEFAULT_PAGE_DELAY, abortController?.signal);
        }
      }
    } finally {
      if (abortKey) {
        AbortService.deleteOperation(abortKey);
      }
    }

    const result: LogsGetResponse = {
      query: Array.from(new URLSearchParams(this.buildQueryParams(normalizedParams)).entries()),
      logs,
      player: playerData ?? null,
      current_page: currentPage,
      max_page: maxPage
    };

    if (result.logs.length > 0 || result.player) {
      await this.cacheManager.set(cacheKey, result);
    }

    return result;
  }

  private normalizeParams(params: LogsGetParams): Required<Omit<LogsGetParams, 'page' | 'auto_next_page'>> & Partial<Pick<LogsGetParams, 'page' | 'auto_next_page'>> {
    let serverNumber = params.server;

    if (serverNumber) {
      if (serverNumber === 1000) {
        serverNumber = 201;
      } else {
        serverNumber = ServerResolver.normalizeServerForApi(serverNumber);
      }
    }

    return {
      server: serverNumber,
      type: params.type,
      skip_type: params.skip_type,
      sort: params.sort ?? 'desc',
      min_period: params.min_period,
      max_period: params.max_period,
      player: params.player,
      ip: params.ip,
      count: params.count,
      limit: params.limit,
      page: params.page,
      auto_next_page: params.auto_next_page
    } as any;
  }

  private buildQueryParams(params: Partial<LogsGetParams>): Record<string, string> {
    const p: Record<string, string> = {};

    if (params.server !== undefined) {
      p.server_number = params.server.toString();
    }

    if (params.type) {
      const types = Array.isArray(params.type) ? params.type : [params.type];
      types.forEach((t) => {
        if (!p['type[]']) p['type[]'] = '';

        p['type[]'] += (p['type[]'] ? ',' : '') + t;
      });
    }

    if (params.skip_type) {
      const skipTypes = Array.isArray(params.skip_type) ? params.skip_type : [params.skip_type];
      skipTypes.forEach((t) => {
        if (!p['skip_type[]']) p['skip_type[]'] = '';

        p['skip_type[]'] += (p['skip_type[]'] ? ',' : '') + t;
      });
    }

    if (params.sort) {
      p.sort = params.sort;
    }

    if (params.min_period) {
      p.min_period =
        typeof params.min_period === 'string'
          ? params.min_period
          : params.min_period
            .toISOString()
            .replace('T', ' ')
            .replace(/\.\d+Z$/, '');
    }

    if (params.max_period) {
      p.max_period =
        typeof params.max_period === 'string'
          ? params.max_period
          : params.max_period
            .toISOString()
            .replace('T', ' ')
            .replace(/\.\d+Z$/, '');
    }

    if (params.player) {
      p.player = params.player.toString();
    }

    if (params.ip) {
      p.ip = params.ip;
    }

    if (params.count) {
      p.count = params.count.toString();
    }

    if (params.limit) {
      p.limit = params.limit.toString();
    }

    if (params.page) {
      p.page = params.page.toString();
    }

    return p;
  }

  private async fetchPageWithRetry(params: Record<string, string>, signal?: AbortSignal): Promise<string> {
    const urlParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (key === 'type[]') {
        const types = value.split(',');
        types.forEach((t) => urlParams.append('type[]', t));
      } else {
        urlParams.set(key, value);
      }
    }

    const queryString = urlParams.toString().replace(/%2B/g, '+');
    const url = `/?${queryString}`;

    const operation = async () => {
      const response = await this.httpClient.get(url, signal);

      if (response.status >= 400) {
        const error: any = new Error(`HTTP ${response.status}: ${response.statusText || 'Request failed'}`);
        error.status = response.status;
        error.url = `${this.httpClient.getBaseURL()}${url}`;
        throw error;
      }

      return response.data;
    };

    const operationId = `fetch_${this.httpClient.getBaseURL()}`;
    return this.retryService.executeWithRetry(operation, undefined, signal, operationId);
  }

  private parsePage(html: string): { logs: LogEntry[]; maxPage: number } {
    const logElements = this.htmlParser.parseLogsTable(html);
    const logs: LogEntry[] = [];
    for (const element of logElements) {
      try {
        const log = this.logParser.parseLog(element as any);
        if (log) {
          log.type = this.typeDetector.detectType(log.raw);
          logs.push(log);
        }
      } catch (error) {
        logger.warn('Ошибка парсинга лога:', error);
      }
    }

    const maxPage = this.htmlParser.getMaxPage(html) || 1;
    return { logs, maxPage };
  }

  private delay(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      if (signal?.aborted) {
        reject(new Error('canceled'));
        return;
      }

      const timeout = setTimeout(() => {
        if (signal) {
          signal.removeEventListener('abort', abortHandler);
        }

        resolve();
      }, ms);

      const abortHandler = () => {
        clearTimeout(timeout);
        reject(new Error('canceled'));
      };

      if (signal) {
        signal.addEventListener('abort', abortHandler, { once: true });
      }
    });
  }
}

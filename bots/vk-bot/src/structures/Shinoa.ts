import axios, { AxiosHeaders, AxiosInstance } from 'axios';
import { Cookie, CookieJar } from 'tough-cookie';
import { SHINOA_API_TOKEN, SHINOA_KEY, PROXY_ADDRESS } from '~/envs';
import cacheService from '~/services/cache.service';
import { HttpsProxyAgent } from 'https-proxy-agent';
import abortService from '~/services/abort.service';

import {
  IShinoaAPIBusinessResponse,
  IShinoaAPINameResponse,
  IShinoaAPIPunishResponse,
  IShinoaAPIGetByEMailResponse,
  IShinoaAPIGetByVKIDResponse,
  IShinoaAPIPlayerResponse,
  IShinoaAPIGetByTelegramId,
  IShinoaAPIAdminInfo
} from '~/types';

export class ShinoaAPIError extends Error {
  statusCode?: number;
  response?: any;
  isAxiosError: boolean;

  constructor(message: string, statusCode?: number, response?: any, isAxiosError = false) {
    super(message);
    this.name = 'ShinoaAPIError';
    this.statusCode = statusCode;
    this.response = response;
    this.isAxiosError = isAxiosError;
    Object.setPrototypeOf(this, ShinoaAPIError.prototype);
  }
}

export interface ShinoaResult<T> {
  data: T;
  fromCache: boolean;
}

class ShinoaAPI {
  public jar = new CookieJar();
  public readonly BASE_URL = 'https://logs.shinoa.tech';
  private readonly developSession: string;
  private client: AxiosInstance;
  private csrf?: string;
  private readonly CACHE_TTL = 600;
  private proxyAgent: HttpsProxyAgent<string> | undefined = undefined;

  constructor() {
    this.developSession = SHINOA_KEY;

    if (process.env.NODE_ENV === 'development') {
      this.proxyAgent = new HttpsProxyAgent(PROXY_ADDRESS);
    }

    this.client = axios.create({
      baseURL: this.BASE_URL,
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        'content-type': 'application/json',
        'Accept': 'application/json',
        'Referer': this.BASE_URL,
        'Authorization': `Bearer ${SHINOA_API_TOKEN}`,
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'User-Agent': 'ArizonaToolsBot/1.0 (+https://arztools.tech)'
      },
      family: 4, // IPv4
      beforeRedirect: (options, responseDetails) => {
        if (responseDetails?.headers['set-cookie']) {
          this.parseCookies(<string[]>(<unknown>responseDetails.headers['set-cookie']));
        }
      },
      timeout: 15000,
      httpAgent: this.proxyAgent,
      httpsAgent: this.proxyAgent
    });

    this.parseCookies([`develop_session=${this.developSession};`]);
    this.client.interceptors.request.use(async (request) => {
      if (!this.csrf) {
        await this.rfAuth();
      }

      // @ts-ignore
      request.headers = {
        ...request.headers,
        ...this.client.defaults.headers.common
      };
      return request;
    });

    this.client.interceptors.request.use(async (request) => {
      if (!request.headers) {
        request.headers = new AxiosHeaders();
      }

      request.headers.cookie = await this.jar.getCookieString(this.BASE_URL);
      return request;
    });

    this.client.interceptors.response.use(async (response) => {
      if (response.headers['set-cookie']) {
        await this.parseCookies(response.headers['set-cookie'] as string[]);
      }

      return response;
    });
  }

  async parseCookies(cookies: (string | Cookie)[]) {
    for (const rawCookie of cookies) {
      const cookie = rawCookie instanceof Cookie ? rawCookie : Cookie.parse(rawCookie);
      if (cookie) {
        if (cookie.key === 'XSRF-TOKEN') {
          this.client.defaults.headers.common['X-XSRF-TOKEN'] = cookie.value;
        }

        await this.jar.setCookie(cookie, this.BASE_URL);
      }
    }
  }

  private async rfAuth() {
    try {
      this.csrf = 'FAKE';
      const response = await this.client.get('/');
      this.csrf = undefined;
      if (typeof response.data !== 'string') {
        throw new TypeError('response is not string');
      }

      this.csrf = response.data.match(/"csrf-token"\s+value="(?<csrf>[^"]+)"/)?.groups?.csrf;
      if (!this.csrf) {
        throw new TypeError('not found csrf');
      }

      this.client.defaults.headers.common['X-CSRF-TOKEN'] = this.csrf;
    } catch (error) {
      this.csrf = undefined;
      throw error;
    }
  }

  private validateResponse<T>(response: any, expectWrapped = true): T {
    if (expectWrapped) {
      if (!response || typeof response !== 'object') {
        throw new ShinoaAPIError('Invalid response: not an object', undefined, response);
      }

      if (!('data' in response)) {
        throw new ShinoaAPIError('Invalid response: missing data field', undefined, response);
      }

      return response as T;
    }

    return response as T;
  }

  async business(server: number, abortKey?: string): Promise<ShinoaResult<IShinoaAPIBusinessResponse>> {
    const cacheKey = `shinoa:business:${server}`;
    const cached = await cacheService.get<IShinoaAPIBusinessResponse>(cacheKey);
    if (cached) return { data: cached, fromCache: true };

    try {
      let signal: AbortSignal | undefined;
      if (abortKey) {
        const operation = abortService.getOperation(abortKey);
        signal = operation?.controller.signal;
      }

      const response = await this.client.post<IShinoaAPIBusinessResponse>('/api/v1/business', {
        server
      }, {
        signal
      });

      const validated = this.validateResponse<IShinoaAPIBusinessResponse>(response.data);
      await cacheService.set(cacheKey, validated, { lifetime: this.CACHE_TTL });
      return { data: validated, fromCache: false };
    } catch (error: any) {
      if (error.isAxiosError) {
        throw new ShinoaAPIError(
          error.message || 'API request failed',
          error.response?.status,
          error.response?.data,
          true
        );
      }

      throw error;
    }
  }

  async punish(name: string | number, server: number, abortKey?: string): Promise<ShinoaResult<IShinoaAPIPunishResponse>> {
    const cacheKey = `shinoa:punish:${name}:${server}`;
    const cached = await cacheService.get<IShinoaAPIPunishResponse>(cacheKey);
    if (cached) return { data: cached, fromCache: true };

    try {
      let signal: AbortSignal | undefined;
      if (abortKey) {
        const operation = abortService.getOperation(abortKey);
        signal = operation?.controller.signal;
      }

      const response = await this.client.post<IShinoaAPIPunishResponse>('/api/v1/punish', {
        name: String(name),
        server
      }, {
        signal
      });

      const validated = this.validateResponse<IShinoaAPIPunishResponse>(response.data, false);
      await cacheService.set(cacheKey, validated, { lifetime: this.CACHE_TTL });
      return { data: validated, fromCache: false };
    } catch (error: any) {
      if (error.isAxiosError) {
        throw new ShinoaAPIError(
          error.message || 'API request failed',
          error.response?.status,
          error.response?.data,
          true
        );
      }

      throw error;
    }
  }

  async name(name: string | number, server: number, abortKey?: string): Promise<ShinoaResult<IShinoaAPINameResponse>> {
    const cacheKey = `shinoa:name:${name}:${server}`;
    const cached = await cacheService.get<IShinoaAPINameResponse>(cacheKey);
    if (cached) return { data: cached, fromCache: true };

    try {
      let signal: AbortSignal | undefined;
      if (abortKey) {
        const operation = abortService.getOperation(abortKey);
        signal = operation?.controller.signal;
      }

      const response = await this.client.post<IShinoaAPINameResponse>('/api/v1/name', {
        name: String(name),
        server
      }, {
        signal
      });

      const validated = this.validateResponse<IShinoaAPINameResponse>(response.data);
      await cacheService.set(cacheKey, validated, { lifetime: this.CACHE_TTL });
      return { data: validated, fromCache: false };
    } catch (error: any) {
      if (error.isAxiosError) {
        throw new ShinoaAPIError(
          error.message || 'API request failed',
          error.response?.status,
          error.response?.data,
          true
        );
      }

      throw error;
    }
  }

  async player(name: string | number, server: number, abortKey?: string): Promise<ShinoaResult<IShinoaAPIPlayerResponse>> {
    const cacheKey = `shinoa:player:${name}:${server}`;
    const cached = await cacheService.get<IShinoaAPIPlayerResponse>(cacheKey);
    if (cached) return { data: cached, fromCache: true };

    try {
      let signal: AbortSignal | undefined;
      if (abortKey) {
        const operation = abortService.getOperation(abortKey);
        signal = operation?.controller.signal;
      }

      const response = await this.client.post<IShinoaAPIPlayerResponse>('/api/v1/player', {
        name: String(name),
        server
      }, {
        signal
      });

      const validated = this.validateResponse<IShinoaAPIPlayerResponse>(response.data);
      await cacheService.set(cacheKey, validated, { lifetime: this.CACHE_TTL });
      if (validated.data?.info?.id) {
        const cacheKey2 = `shinoa:player:${validated.data.info.id}:${server}`;
        await cacheService.set(cacheKey2, validated, { lifetime: this.CACHE_TTL });
      }

      return { data: validated, fromCache: false };
    } catch (error: any) {
      if (error.isAxiosError) {
        throw new ShinoaAPIError(
          error.message || 'API request failed',
          error.response?.status,
          error.response?.data,
          true
        );
      }

      throw error;
    }
  }

  async getByVkId(id: number, abortKey?: string): Promise<ShinoaResult<IShinoaAPIGetByVKIDResponse>> {
    const cacheKey = `shinoa:vkid:${id}`;
    const cached = await cacheService.get<IShinoaAPIGetByVKIDResponse>(cacheKey);
    if (cached) return { data: cached, fromCache: true };

    try {
      let signal: AbortSignal | undefined;
      if (abortKey) {
        const operation = abortService.getOperation(abortKey);
        signal = operation?.controller.signal;
      }

      const response = await this.client.post<IShinoaAPIGetByVKIDResponse>('/api/v1/get-by-vkid', { id }, {
        signal
      });

      const validated = this.validateResponse<IShinoaAPIGetByVKIDResponse>(response.data);
      await cacheService.set(cacheKey, validated, { lifetime: this.CACHE_TTL });
      return { data: validated, fromCache: false };
    } catch (error: any) {
      if (error.isAxiosError) {
        throw new ShinoaAPIError(
          error.message || 'API request failed',
          error.response?.status,
          error.response?.data,
          true
        );
      }

      throw error;
    }
  }

  async getByTelegramId(id: string, abortKey?: string): Promise<ShinoaResult<IShinoaAPIGetByTelegramId>> {
    const cacheKey = `shinoa:telegram:${id}`;
    const cached = await cacheService.get<IShinoaAPIGetByTelegramId>(cacheKey);
    if (cached) return { data: cached, fromCache: true };

    try {
      let signal: AbortSignal | undefined;
      if (abortKey) {
        const operation = abortService.getOperation(abortKey);
        signal = operation?.controller.signal;
      }

      const response = await this.client.post<IShinoaAPIGetByTelegramId>('/api/v1/get-by-telegram', { id }, {
        signal
      });

      const validated = this.validateResponse<IShinoaAPIGetByTelegramId>(response.data, false);
      await cacheService.set(cacheKey, validated, { lifetime: this.CACHE_TTL });
      return { data: validated, fromCache: false };
    } catch (error: any) {
      if (error.isAxiosError) {
        throw new ShinoaAPIError(
          error.message || 'API request failed',
          error.response?.status,
          error.response?.data,
          true
        );
      }

      throw error;
    }
  }

  async getByEmail(email: string, abortKey?: string): Promise<ShinoaResult<IShinoaAPIGetByEMailResponse>> {
    const cacheKey = `shinoa:email:${email}`;
    const cached = await cacheService.get<IShinoaAPIGetByEMailResponse>(cacheKey);
    if (cached) return { data: cached, fromCache: true };

    try {
      let signal: AbortSignal | undefined;
      if (abortKey) {
        const operation = abortService.getOperation(abortKey);
        signal = operation?.controller.signal;
      }

      const response = await this.client.post<IShinoaAPIGetByEMailResponse>('/api/v1/get-by-email', { email }, {
        signal
      });

      const validated = this.validateResponse<IShinoaAPIGetByEMailResponse>(response.data);
      await cacheService.set(cacheKey, validated, { lifetime: this.CACHE_TTL });
      return { data: validated, fromCache: false };
    } catch (error: any) {
      if (error.isAxiosError) {
        throw new ShinoaAPIError(
          error.message || 'API request failed',
          error.response?.status,
          error.response?.data,
          true
        );
      }

      throw error;
    }
  }

  async getAdminList(server: number, abortKey?: string): Promise<ShinoaResult<IShinoaAPIAdminInfo>> {
    const cacheKey = `shinoa:adminlist:${server}`;
    const cached = await cacheService.get<IShinoaAPIAdminInfo>(cacheKey);
    if (cached) return { data: cached, fromCache: true };

    try {
      let signal: AbortSignal | undefined;
      if (abortKey) {
        const operation = abortService.getOperation(abortKey);
        signal = operation?.controller.signal;
      }

      const response = await this.client.get<IShinoaAPIAdminInfo>(`/api/v1/other/getAdmins?type=admins&server=${server}`, {
        signal
      });

      const validated = this.validateResponse<IShinoaAPIAdminInfo>(response.data);
      await cacheService.set(cacheKey, validated, { lifetime: this.CACHE_TTL });
      return { data: validated, fromCache: false };
    } catch (error: any) {
      if (error.isAxiosError) {
        throw new ShinoaAPIError(
          error.message || 'API request failed',
          error.response?.status,
          error.response?.data,
          true
        );
      }

      throw error;
    }
  }

  async getLeadersList(server: number, abortKey?: string): Promise<ShinoaResult<IShinoaAPIAdminInfo>> {
    const cacheKey = `shinoa:leaderslist:${server}`;
    const cached = await cacheService.get<IShinoaAPIAdminInfo>(cacheKey);
    if (cached) return { data: cached, fromCache: true };

    try {
      let signal: AbortSignal | undefined;
      if (abortKey) {
        const operation = abortService.getOperation(abortKey);
        signal = operation?.controller.signal;
      }

      const response = await this.client.get<IShinoaAPIAdminInfo>(`/api/v1/other/getAdmins?type=leaders&server=${server}`, {
        signal
      });

      const validated = this.validateResponse<IShinoaAPIAdminInfo>(response.data);
      await cacheService.set(cacheKey, validated, { lifetime: this.CACHE_TTL });
      return { data: validated, fromCache: false };
    } catch (error: any) {
      if (error.isAxiosError) {
        throw new ShinoaAPIError(
          error.message || 'API request failed',
          error.response?.status,
          error.response?.data,
          true
        );
      }

      throw error;
    }
  }

  async getAdminInfo(server: number, id: string | number, abortKey?: string): Promise<ShinoaResult<IShinoaAPIAdminInfo>> {
    const cacheKey = `shinoa:admininfo:${server}:${id}`;
    const cached = await cacheService.get<IShinoaAPIAdminInfo>(cacheKey);
    if (cached) return { data: cached, fromCache: true };

    try {
      let signal: AbortSignal | undefined;
      if (abortKey) {
        const operation = abortService.getOperation(abortKey);
        signal = operation?.controller.signal;
      }

      const response = await this.client.get<IShinoaAPIAdminInfo>(`/api/v1/other/getAdmins?type=admins&server=${server}&id=${id}`, {
        signal
      });

      const validated = this.validateResponse<IShinoaAPIAdminInfo>(response.data);
      await cacheService.set(cacheKey, validated, { lifetime: this.CACHE_TTL });
      return { data: validated, fromCache: false };
    } catch (error: any) {
      if (error.isAxiosError) {
        throw new ShinoaAPIError(
          error.message || 'API request failed',
          error.response?.status,
          error.response?.data,
          true
        );
      }

      throw error;
    }
  }

  // ! Не работает (server-side)
  async vcCurrency(abortKey?: string): Promise<ShinoaResult<any>> {
    const cacheKey = `shinoa:vccurrency`;
    const cached = await cacheService.get(cacheKey);
    if (cached) return { data: cached, fromCache: true };

    try {
      let signal: AbortSignal | undefined;
      if (abortKey) {
        const operation = abortService.getOperation(abortKey);
        signal = operation?.controller.signal;
      }

      const response = await this.client.get('/api/v1/vc/currency', { signal });

      await cacheService.set(cacheKey, response.data, { lifetime: this.CACHE_TTL });
      return { data: response.data, fromCache: false };
    } catch (error: any) {
      if (error.isAxiosError) {
        throw new ShinoaAPIError(
          error.message || 'API request failed',
          error.response?.status,
          error.response?.data,
          true
        );
      }

      throw error;
    }
  }
}

export default new ShinoaAPI();

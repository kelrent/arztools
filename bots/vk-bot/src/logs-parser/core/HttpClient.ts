import { CookieJar } from 'tough-cookie';
import axios, { AxiosResponse } from 'axios';
import { HttpClientConfig, TypedAxiosInstance } from '../types';
import { DEFAULT_REQUEST_TIMEOUT } from '../constants';
import { RequestLogger } from '../services/RequestLogger';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { PROXY_ADDRESS } from '~/envs';

export class HttpClient {
  private jar = new CookieJar();
  private client: TypedAxiosInstance;
  private readonly domain: string;
  private requestLogger?: RequestLogger;
  private proxyAgent: HttpsProxyAgent<string> | undefined = undefined;

  constructor(config: HttpClientConfig, requestLogger?: RequestLogger) {
    this.domain = config.baseURL.replace(/\/$/, '');
    this.requestLogger = requestLogger;

    if (process.env.NODE_ENV === 'development') {
      this.proxyAgent = new HttpsProxyAgent(PROXY_ADDRESS);
    }

    this.client = axios.create({
      baseURL: this.domain,
      validateStatus: config.validateStatus ?? null,
      withCredentials: true,
      timeout: config.timeout ?? DEFAULT_REQUEST_TIMEOUT,
      headers: {
        "User-Agent": "ArizonaToolsBot/1.0 (+https://arztools.tech)",
        "Accept": "text/html",
        "Cookie": config.cookie
      },
      httpAgent: this.proxyAgent,
      httpsAgent: this.proxyAgent
    }) as TypedAxiosInstance;

    this.client.interceptors.request.use((config) => {
      const cookies = this.jar.getCookiesSync(this.domain);
      if (cookies.length > 0) {
        config.headers.cookie = cookies.map((cookie) => cookie.toString()).join('; ');
      }

      return config;
    });

    this.client.interceptors.response.use(
      (response) => {
        const setCookieHeaders = response.headers['set-cookie'];
        if (setCookieHeaders) {
          setCookieHeaders.forEach((cookie) => {
            this.jar.setCookieSync(cookie, this.domain);
          });
        }

        return response;
      },
      (error) => {
        if (error.response?.status === 401) {
          this.jar.removeAllCookies();
        }

        return Promise.reject(error);
      }
    );
  }

  async get(url: string, signal?: AbortSignal): Promise<AxiosResponse<string>> {
    const startTime = Date.now();

    if (this.requestLogger) {
      this.requestLogger.logRequest('GET', `${this.domain}${url}`);
    }

    try {
      const response = await this.client.get<string>(url, {
        signal
      });

      const duration = Date.now() - startTime;

      if (this.requestLogger) {
        this.requestLogger.logResponse('GET', `${this.domain}${url}`, response.status, duration);
      }

      return response;
    } catch (error) {
      if (this.requestLogger && (error as Error).message !== 'canceled') {
        this.requestLogger.logError('GET', `${this.domain}${url}`, error as Error);
      }

      throw error;
    }
  }

  getBaseURL(): string {
    return this.domain;
  }

  setCookie(cookie: string): void {
    this.jar.setCookieSync(cookie, this.domain);
  }

  getCookies(): string {
    const cookies = this.jar.getCookiesSync(this.domain);
    return cookies.map((cookie) => cookie.toString()).join('; ');
  }

  clearCookies(): void {
    this.jar.removeAllCookies();
  }
}

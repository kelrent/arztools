import { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { IElement } from 'happy-dom';

export interface ParsedLogElement {
  element: IElement;
  date: string;
  raw: string;
  type: string;
}

export interface ParseContext {
  serverNumber?: number;
  skipTypes?: string[];
  playerFilter?: string | number;
}

export interface HttpTransport {
  request: (options: any, handleResponse: any) => any;
}

export interface TypedAxiosInstance extends AxiosInstance {
  defaults: {
    baseURL?: string;
    timeout: number;
    headers: any;
    validateStatus: ((status: number) => boolean) | null;
    transport?: HttpTransport;
  };
}

export interface RequestConfig extends InternalAxiosRequestConfig {
  headers: any;
}

export interface ResponseWithSetCookie extends AxiosResponse {
  headers: {
    'set-cookie'?: string[];
    [key: string]: any;
  };
}

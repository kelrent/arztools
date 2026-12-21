import { MessageContext } from 'vk-io';

export type AllowArray<T> = T | T[];

export interface IServerParse {
  name: string;
  title: string;
  url: string | null;
  type: 'crmp' | 'samp' | 'mobile';
}

export interface CreateServerParseProcessOptions {
  needParse: IServerParse;
  ctx: MessageContext;
  days: number;
}

export interface CreateServersParseProcessOptions {
  needParse: IServerParse[];
  ctx: MessageContext;
  days: number;
}

export interface IResultsTech {
  serverName: string;
  count: number;
  status: 'error' | 'success';
  urlOldThread?: string;
  sectionUrl?: string;
  reason?: string;
  time: string;
  hours?: number;
  hasManyHour?: boolean;
  hasManyHourTechCf?: boolean;
}

import axios, { AxiosInstance } from 'axios';
import { ARIZONA_V_API_URL, ARIZONA_V_API_KEY } from '~/envs';
import { dateToHuman } from '~/helpers/dateFormatHelper';

interface IResponse<T> {
  success?: boolean;
  error?: number;
  error_text?: number;
  data?: T;
  debug?: {
    body: any;
    query: any;
    params: any;
    delay: string;
  };
}

export interface IAdminInfo {
  nickname: string;
  cid: string;
  level: number;
  isOnline: boolean;
  admin_api: {
    id: number;
    name: string;
    admin: number;
  } | null;
}

interface IOnlineInfo {
  id: number;
  server_id: number;
  cid: number;
  nickname: string;
  online: number;
  created_at: string;
}

class ArizonaVApi {
  private instance: AxiosInstance;

  constructor() {
    this.instance = axios.create({
      baseURL: ARIZONA_V_API_URL,
      timeout: 5000,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': ARIZONA_V_API_KEY
      }
    });
  }

  async getAdminInfo(server: number, nickname: string): Promise<IResponse<IAdminInfo>> {
    try {
      const { data } = await this.instance.get<IResponse<IAdminInfo>>('/api/aTools/dev/findAdmin', {
        data: { server, nickname }
      });
      return data;
    } catch {
      return { success: false };
    }
  }

  async getOnlineAdmins(nickname: string, server: number, start: Date, end: Date) {
    try {
      const { data } = await this.instance.get<IResponse<IOnlineInfo[]>>('/api/aTools/dev/get-admin-online', {
        data: { nickname, server, start: dateToHuman(start, false), end: dateToHuman(end, false) }
      });
      return data;
    } catch {
      return { success: false };
    }
  }
}

export default new ArizonaVApi();

export type LauncherProjectKeys = 'arizona' | 'arizonaMobile' | 'arizona_staging' | 'rodina' | 'rodinaMobile' | 'testRodinaMobile' | 'arizonav' | 'village';

export interface ILauncherServerData {
  number: number;
  name: string;
  ip: string;
  port: number;
  online: number;
  maxplayers: number;
  password: boolean | number;
  vk?: string;
  tg?: string;
  inst?: string;
  icon?: string;
  additionalIps: string[];
  plotPoints: {
    online: number;
    time: number;
  }[];
  donateMultiplier?: number;
  experienceMultiplier?: number;
}

export type IResponseLauncherStats = {
  [key in LauncherProjectKeys]: ILauncherServerData[];
};

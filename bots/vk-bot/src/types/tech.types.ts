export interface ITechAdmin {
  id: number;
  vkId: number;
  discordId: string | null;
  nickname: string | null;
  server: number;
  post: string | null;
  email: string | null;
  access: number;
  createdAt: Date;
  updatedAt: Date;
}

export enum TechAdmin {
  NoRights = 0, // Без доступа
  Admin = 1, // Куратор и прочие админы
  TechAdmin = 2, // Тех. адм
  ServerTechAdmin = 3, // Ответственный тех. администратор по серверу
  DeputyGA = 4, // ЗГА
  GeneralAdmin = 5, // ГА
  AssistHeadTech = 6, // Помощник рук теха
  DeputyHeadTech = 7, // Зам рук теха
  HeadTech = 8, // Рук теха
  Developer = 9 // Разработчик
}

export type TTechConference = {
  id: number;
  name: string;
  createdAt: Date;
  access: number[];
  peerId: number;
  peerUserId: number;
  needMute: boolean;
  type: any;
}

export const TechAdminLabels: Record<TechAdmin, string> = {
  [TechAdmin.NoRights]: 'Без доступа',
  [TechAdmin.Admin]: 'Администратор',
  [TechAdmin.AssistHeadTech]: 'Помощник рук-во тех. раздела',
  [TechAdmin.TechAdmin]: 'Технический администратор',
  [TechAdmin.ServerTechAdmin]: 'Ответственный тех. администратор по серверу',
  [TechAdmin.DeputyGA]: 'Заместитель Главного Администратора',
  [TechAdmin.GeneralAdmin]: 'Главный администратор',
  [TechAdmin.DeputyHeadTech]: 'Заместитель руководителя тех. раздела',
  [TechAdmin.HeadTech]: 'Руководитель тех. раздела',
  [TechAdmin.Developer]: 'Разработчик'
};

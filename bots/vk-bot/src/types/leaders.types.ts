export interface ILeadersConference {
  id: number;
  rootpeer: number;
  mainpeer: number;
  server: number;
  spheres: number[];
}

export interface ILeadersFinanceLog {
  idfin: number;
  idServer: number;
  idfrac: number;
  nick: string | null;
  datelog: string;
  operation: string;
  count: number;
  countall: number;
}

export interface ILeadersFraction {
  idfrac: number;
  fractionname: string;
  fullname: string;
  projectType: number;
  logpars: string;
  isPrivate: boolean;
  isGos: boolean;
  showInFractionList: boolean;
}

export interface ILeadersInactive {
  idinact: number;
  idlead: number;
  firstinactive: string;
  lastinactive: string;
  lastInactiveBase: string | null;
  reason: string;
  urlforum: string | null;
  status: number;
  usercheck: string | null;
  accepttime: string | null;
}

export interface ILeadersLeaderLog {
  idLeaderLog: number;
  idLeader: number;
  idWhoChangeLeader: number;
  whoChangeLeader: string;
  whoChangeLeaderAdmin: boolean;
  permWhoChangeLeader: string | null;
  idServerChanges: number;
  typeLog: string;
  valueChange: string | null;
  oldValue: string | null;
  newValue: string | null;
  reason: string | null;
  showLogLeader: boolean;
  datetimeChange: string;
}

export interface ILeadersLeader {
  idlead: number;
  iduser: number;
  nickleader: string | null;
  idAccount: number;
  serverLeader: number;
  rank: number;
  vidfrac: number;
  postdate: string;
  postreason: string;
  balls: number;
  vigs: number;
  preds: number;
  defends: number;
  dayssrok: number;
  about: string | null;
  active: boolean;
  lastdate: string | null;
  lastreason: string | null;
  dateadd: string;
  logupdate: string;
  regIp: string | null;
  lastIp: string | null;
}

export interface ILeadersLogsPanel {
  idlog: number;
  idlead: number;
  type: number;
  date: string;
  text: string | null;
}

export interface ILeadersPermission {
  idperm: number;
  idrole: number;
  ADD_LEADER: boolean;
  CHANGE_LEADER: boolean;
  REMOVE_LEADER: boolean;
  SHOW_LEADER: boolean;
  UP_LEADER: boolean;
  CHANGE_USER: boolean;
  REMOVE_USER: boolean;
  CHANGE_MY_NICK: boolean;
  RUK_SERVER: boolean;
  ITS_LEADER: boolean;
  SHOW_FRACTIONS: boolean;
  CHANGE_SETTINGS: boolean;
}

export interface ILeadersRankHistory {
  idRank: number;
  datetimeChange: string;
  idServer: number;
  nickLeader: string;
  nickPlayer: string;
  idFraction: number;
  rankChange: string | null;
  type: string;
  uvalreason: string | null;
  sellCount: string | null;
}

export interface ILeadersRole {
  idrole: number;
  idServer: number | null;
  rolename: string;
  bffrole: string;
  srcrole: string;
  stage: number;
  addrole: boolean;
  spheresForRole: string | null;
  needServerSet: boolean;
  canChangeRole: boolean;
}

export interface ILeadersServer {
  idServer: number;
  serverName: string;
  projectType: number;
  active: boolean;
  logs: boolean;
  serverIdInLogs: number;
  LEAD_GOS_MAX_VIGS: number;
  LEAD_GOS_MAX_PREDS: number;
  ZAM_GOS_MAX_VIGS: number;
  ZAM_GOS_MAX_PREDS: number;
  LEAD_NEL_MAX_VIGS: number;
  LEAD_NEL_MAX_PREDS: number;
  ZAM_NEL_MAX_VIGS: number;
  ZAM_NEL_MAX_PREDS: number;
  LEAD_GOS_STANDART_BALLS: number;
  ZAM_GOS_STANDART_BALLS: number;
  LEAD_NEL_STANDART_BALLS: number;
  ZAM_NEL_STANDART_BALLS: number;
}

export interface ILeadersSpere {
  idsphere: number;
  idServer: number;
  namesphere: string;
  bff: string;
  projectType: number;
  fractionsInSphere: string;
  spheresControle: string;
  techSphere: boolean;
  showInListSpheres: boolean;
  showLeadersFractionsSphere: boolean;
  setSphereForLeader: boolean;
  iconSphere: string | null;
  colorSphere: string | null;
}

export interface ILeadersUser {
  id: number;
  idds: string | null;
  vkid: string | null;
  nick: string;
  primeServer: number | null;
  roleid: number;
  sphereid: string | null;
  admin: boolean;
  remove: boolean;
  datereg: string;
  typereg: number;
  prim: string | null;
  lastonline: string;
  lastchangenick: string;
  dateChangeRole: string;
}

export interface ILeadersUserLog {
  idUsersLog: number;
  idWhoChangeUser: number;
  idUser: number;
  whoChangeUser: string;
  whoChangeUserAdmin: boolean;
  permWhoChangeUser: string | null;
  idServerChanges: number;
  typeLog: string;
  oldValue: string;
  newValue: string;
  reason: string | null;
  datetimeChange: string;
}

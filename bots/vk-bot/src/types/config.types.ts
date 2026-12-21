import { PresenceData } from 'discord.js';

export interface IDeveloper {
  name: string;
  icon: string;
  text: string;
}

export interface IListDeveloper {
  [id: number]: IDeveloper;
}

export interface IPathVK {
  commands: string;
  modules: string;
  buttons: string;
  crons: string;
}

export interface IConfigVK {
  developers: IListDeveloper;
  paths: IPathVK;
}

export interface IPathDiscord {
  autocomplete: string;
  buttons: string;
  command: string;
  contextMenus: string;
  modals: string;
  selectMenus: string;
}

export interface IConfigDiscord {
  developers: string[];
  evalChannels: string[];
  token: string;
  path: {
    interaction: IPathDiscord;
    modules: string;
    crons: string;
  };
  presence: PresenceData | undefined;
}

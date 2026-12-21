import { ClientEvents } from 'discord.js';
import { ContextPossibleTypes } from 'vk-io/lib/updates/updates';
import { AllowArray } from 'vk-io/lib/types';

export type TVoiceStateEventNames = 'joinVoice' | 'leftVoice' | 'moveVoice' | 'muteVoice' | 'unMuteVoice' | 'muteGlobalVoice' | 'unMuteGlobalVoice' | 'muteVoiceSelf' | 'unMuteVoiceSelf';

export type TGuildMemberEventName = 'addRole' | 'removeRole' | 'timeoutAdd' | 'timeoutRemove' | 'changeNickname';

export interface IBeforeEventsCallback {
  name: string;
  callback: IBeforeEventsExecuteFunction;
}

export interface IBeforeEventsExecuteFunction {
  (...args: any[]): void;
}

export interface IEventHandler {
  (...args: any[]): void;
}

export interface IFunctionMap {
  [eventName: string]: Array<(...args: any[]) => Promise<void>>;
}

export type TEventHandler<T extends any[] = any[]> = (...args: T) => void;

export type TEventCallbacks<T extends any[] = any[]> = Record<string, TEventHandler<T>[]>;

export type TPlatformCallbacks = {
  vk: TEventCallbacks;
  discord: TEventCallbacks;
};

export type TServiceType = 'vk' | 'discord';

export type TEventsName<T extends TServiceType> = T extends 'discord' ? keyof ClientEvents : AllowArray<'unsupported_event' | ContextPossibleTypes>;

export type TEventRegistryEvents = {
  [key in TServiceType]: Record<string, TEventHandler[]>;
};

export type TEventRegistryCallbacks = {
  [key in TServiceType]: Record<string, IBeforeEventsCallback[]>;
};

export type TMiddlewareRegistry = {
  [key in TServiceType]: Record<string, IBeforeEventsCallback[]>;
};

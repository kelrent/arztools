import { ContextPossibleTypes } from 'vk-io/lib/updates/updates';
import { VK } from 'vk-io';
import { IBeforeEventsCallback, TEventHandler, TEventRegistryCallbacks, TEventRegistryEvents, TEventsName, TServiceType } from '~/types';
import { Client, ClientEvents } from 'discord.js';

class EventRegistry {
  private events: TEventRegistryEvents = {
    vk: {},
    discord: {}
  };

  private eventsCallbacks: TEventRegistryCallbacks = {
    vk: {},
    discord: {}
  };

  async registerEvent<T extends TServiceType>(service: TServiceType, eventName: TEventsName<T>, callback: TEventHandler, callbackValidate: IBeforeEventsCallback[] | null = null) {
    const eventNameStr = eventName as string;

    if (!this.events[service][eventNameStr]) {
      this.events[service][eventNameStr] = [];
    }

    if (['voiceStateUpdate', 'guildMemberUpdate', 'guildMemberRemove'].includes(eventNameStr)) {
      this.events[service][eventNameStr] = [callback];
    } else {
      this.events[service][eventNameStr].push(callback);
    }

    if (callbackValidate) {
      if (!this.eventsCallbacks[service][eventNameStr]) {
        this.eventsCallbacks[service][eventNameStr] = [];
      }

      for (const cb of callbackValidate) {
        if (!this.eventsCallbacks[service][eventNameStr].find((c) => c.name === cb.name)) {
          this.eventsCallbacks[service][eventNameStr].push(cb);
        }
      }
    }
  }

  getEvents(service: TServiceType): Record<string, TEventHandler[]> {
    return this.events[service];
  }

  async initEventsDiscord(bot: Client) {
    for (const eventName in this.events['discord']) {
      bot.on(eventName as keyof ClientEvents, async (...args: any[]) => {
        for (const cb of this.eventsCallbacks['discord'][eventName] ?? []) {
          await cb.callback(...args);
        }
        this.events['discord'][eventName]?.forEach((cb) => cb(...args));
      });
    }
  }

  async initEventsVK(vk: VK) {
    for (const eventName in this.events['vk']) {
      vk.updates.on(eventName as 'unsupported_event' & keyof ContextPossibleTypes, (...args: any[]) => {
        this.eventsCallbacks['vk'][eventName]?.forEach((cb) => cb.callback(...args));
        this.events['vk'][eventName]?.forEach((cb) => cb(...args));
      });
    }
  }
}

export default new EventRegistry();

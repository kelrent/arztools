import { TEventHandler, TPlatformCallbacks, TServiceType } from '~/types';
import { AllowArray } from 'vk-io/lib/types';
import { ContextPossibleTypes } from 'vk-io/lib/updates/updates';
import vk from '~/bots/vk';

type TEventName = ContextPossibleTypes & 'unsupported_event';

class BaseEvent<T extends unknown[]> {
  private callbacks: TPlatformCallbacks = {
    vk: {},
    discord: {}
  };

  constructor(
    private service: TServiceType,
    eventName: TEventName,
    callback: TEventHandler<T>
  ) {
    this.registerEvent(eventName, callback);
  }

  private registerEvent(eventName: TEventName, callback: TEventHandler<T>) {
    this.initializeEvent(eventName);
    this.addCallback(eventName, callback);
  }

  private initializeEvent(eventName: TEventName) {
    if (!this.callbacks[this.service][eventName]) {
      this.callbacks[this.service][eventName] = [];

      if (this.service === 'vk' && vk.client?.updates) {
        vk.client.updates.on(eventName as AllowArray<TEventName>, (...args: unknown[]) => {
          this.executeCallbacks(eventName, args as T);
        });
      }
    }
  }

  private addCallback(eventName: TEventName, callback: TEventHandler<T>) {
    this.callbacks[this.service][eventName].push(callback);
  }

  private executeCallbacks(eventName: TEventName, args: T) {
    this.callbacks[this.service][eventName].forEach((cb) => cb(...args));
  }
}

export default BaseEvent;

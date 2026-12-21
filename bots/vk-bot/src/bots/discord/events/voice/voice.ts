import { Events, VoiceState } from 'discord.js';
import { IBeforeEventsCallback, IFunctionMap, TVoiceStateEventNames } from '~/types';
import eventRegistry from '~/structures/EventRegistry';
import logger from '~/logger';

class VoiceStateUpdateEvent {
  private functions: IFunctionMap = {};

  private async handle(oldMember: VoiceState, newMember: VoiceState) {
    if (!oldMember.channel && newMember.channel) {
      await this.execute('joinVoice', newMember, newMember.channel);
    }

    if (oldMember.channel && !newMember.channel) {
      await this.execute('leftVoice', oldMember, oldMember.channel);
    }

    if (oldMember.channel && newMember.channel && oldMember.channel.id !== newMember.channel.id) {
      await this.execute('moveVoice', newMember, oldMember.channel, newMember.channel);
    }

    const wasServerMuted = oldMember.serverMute;
    const isServerMuted = newMember.serverMute;
    const wasServerDeaf = oldMember.serverDeaf;
    const isServerDeaf = newMember.serverDeaf;

    const wasSelfMuted = oldMember.selfMute || oldMember.selfDeaf;
    const isSelfMuted = newMember.selfMute || newMember.selfDeaf;

    const wasGloballyMuted = wasServerMuted || wasServerDeaf || wasSelfMuted;
    const isGloballyMuted = isServerMuted || isServerDeaf || isSelfMuted;

    if ((!wasServerMuted && isServerMuted) || (!wasServerDeaf && isServerDeaf)) {
      await this.execute('muteVoice', newMember, oldMember.channel);
    } else if ((wasServerMuted && !isServerMuted) || (wasServerDeaf && !isServerDeaf)) {
      await this.execute('unMuteVoice', newMember, oldMember.channel);
    }

    if (!wasSelfMuted && isSelfMuted) {
      await this.execute('muteVoiceSelf', newMember, oldMember.channel);
    } else if (wasSelfMuted && !isSelfMuted) {
      await this.execute('unMuteVoiceSelf', newMember, oldMember.channel);
    }

    if (!wasGloballyMuted && isGloballyMuted) {
      await this.execute('muteGlobalVoice', newMember, oldMember.channel);
    } else if (wasGloballyMuted && !isGloballyMuted) {
      await this.execute('unMuteGlobalVoice', newMember, oldMember.channel);
    }
  }

  private async execute(eventName: TVoiceStateEventNames, ...args: any[]) {
    if (!this.functions[eventName]) {
      return;
    }

    for (const fn of this.functions[eventName]) {
      try {
        if (typeof fn !== 'function') {
          continue;
        }

        await fn(...args);
      } catch (err) {
        logger.error(err);
      }
    }
  }

  public addFunction(eventName: TVoiceStateEventNames, callback: (...args: any[]) => Promise<void>, callbacks: IBeforeEventsCallback[] = []): void {
    if (!this.functions[eventName]) {
      this.functions[eventName] = [];
    }

    this.functions[eventName].push(callback);
    this.register(callbacks);
  }

  public async register(callbacks: IBeforeEventsCallback[] = []) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.VoiceStateUpdate, (oldState: VoiceState, newState: VoiceState) => this.handle(oldState, newState), [...callbacks]);
  }
}

const voiceStateUpdateEvent = new VoiceStateUpdateEvent();
export default voiceStateUpdateEvent;

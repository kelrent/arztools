import { AuditLogEvent, Events, GuildAuditLogsEntry, GuildMember } from 'discord.js';
import { IBeforeEventsCallback, TGuildMemberEventName, IFunctionMap } from 'types';
import logger from '~/logger';
import eventRegistry from '~/structures/EventRegistry';

class GuildMemberUpdateEvent {
  private functions: IFunctionMap = {};

  private async handle(oldMember: GuildMember, newMember: GuildMember) {
    if (oldMember.roles.cache.size < newMember.roles.cache.size || oldMember.roles.cache.size > newMember.roles.cache.size) {
      const entry = await oldMember.guild.fetchAuditLogs({ limit: 5, type: AuditLogEvent.MemberRoleUpdate });
      const possibleRoleLog = entry.entries.find((e: GuildAuditLogsEntry<AuditLogEvent.MemberRoleUpdate>) => {
        const now = BigInt(Date.now());
        const id = BigInt(e.id);
        return e.targetId === oldMember.id && now / (id / 4194304n + 1420070400000n) < 3000n;
      });

      const changes = possibleRoleLog?.changes[0].new;
      if (Array.isArray(changes) && changes.length !== 0) {
        const roles = changes.filter((change) => typeof change === 'object' && 'id' in change).map((change) => oldMember.guild.roles.cache.get((change as { id: string }).id));
        if (!roles[0]) {
          return;
        }

        const role = oldMember.guild.roles.cache.get(roles[0].id);
        if (oldMember.roles.cache.size < newMember.roles.cache.size) {
          await this.execute('addRole', oldMember, newMember, possibleRoleLog, role);
        } else {
          await this.execute('removeRole', oldMember, newMember, possibleRoleLog, role);
        }
      }
    }

    if (
      (!oldMember.isCommunicationDisabled() && newMember.isCommunicationDisabled()) ||
      (oldMember.isCommunicationDisabled() && !newMember.isCommunicationDisabled()) ||
      oldMember.nickname !== newMember.nickname
    ) {
      const entry = await oldMember.guild.fetchAuditLogs({ limit: 5, type: AuditLogEvent.MemberUpdate });
      const possibleTimeOutLogOrNickname = entry.entries.find((e) => {
        const now = BigInt(Date.now());
        const id = BigInt(e.id);
        return e.targetId === oldMember.id && now / (id / 4194304n + 1420070400000n) < 3000n;
      });

      if (possibleTimeOutLogOrNickname) {
        if (!oldMember.isCommunicationDisabled() && newMember.isCommunicationDisabled()) {
          await this.execute('timeoutAdd', oldMember, newMember, possibleTimeOutLogOrNickname);
        } else if (oldMember.isCommunicationDisabled() && !newMember.isCommunicationDisabled()) {
          await this.execute('timeoutRemove', oldMember, newMember, possibleTimeOutLogOrNickname);
        } else if (oldMember.nickname !== newMember.nickname) {
          await this.execute('changeNickname', oldMember, newMember, possibleTimeOutLogOrNickname);
        }
      }
    }
  }

  private async execute(eventName: TGuildMemberEventName, ...args: any[]) {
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

  public addFunction(eventName: TGuildMemberEventName, callback: (...args: any[]) => Promise<void>, callbacks: IBeforeEventsCallback[] = []): void {
    if (!this.functions[eventName]) {
      this.functions[eventName] = [];
    }

    this.functions[eventName].push(callback);

    this.register(callbacks);
  }

  public async register(callbacks: IBeforeEventsCallback[] = []) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildMemberUpdate, (oldMember: GuildMember, newMember: GuildMember) => this.handle(oldMember, newMember), [...callbacks]);
  }
}

const guildMemberUpdateEvent = new GuildMemberUpdateEvent();
export default guildMemberUpdateEvent;

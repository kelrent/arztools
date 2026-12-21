import { AuditLogEvent, Events, GuildAuditLogsEntry, GuildMember } from 'discord.js';
import { IBeforeEventsCallback } from 'types';
import logger from '~/logger';
import eventRegistry from '~/structures/EventRegistry';
class GuildMemberRemoveEvent {
  private functions: Array<(...args: any[]) => Promise<void>> = [];

  private async handle(member: GuildMember) {
    const entry = await member.guild.fetchAuditLogs({ limit: 5, type: AuditLogEvent.MemberKick });

    let log: GuildAuditLogsEntry<AuditLogEvent.MemberKick, 'Delete', 'User'> | undefined;

    if (entry && entry.entries && entry.entries.size !== 0) {
      log = entry.entries.find((e: GuildAuditLogsEntry<AuditLogEvent.MemberKick>) => {
        const now = BigInt(Date.now());
        const id = BigInt(e.id);
        return e.targetId === member.id && now / (id / 4194304n + 1420070400000n) < 3000n;
      });
    }

    await this.execute(member, log);
  }

  private async execute(...args: any[]) {
    if (!this.functions.length) {
      return;
    }

    for (const fn of this.functions) {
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

  public addFunction(callback: (...args: any[]) => Promise<void>, callbacks: IBeforeEventsCallback[] = []): void {
    this.functions.push(callback);
    this.register(callbacks);
  }

  public async register(callbacks: IBeforeEventsCallback[] = []) {
    await eventRegistry.registerEvent<'discord'>('discord', Events.GuildMemberUpdate, (member: GuildMember) => this.handle(member), [...callbacks]);
  }
}

const guildMemberRemoveEvent = new GuildMemberRemoveEvent();
export default guildMemberRemoveEvent;

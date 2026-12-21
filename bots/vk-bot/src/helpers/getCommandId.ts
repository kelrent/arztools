import { Client, Guild } from 'discord.js';
import ClientDiscord from '~/structures/ClientDiscord';

/**
 * Gets a ID the Discord command
 * @param {ClientDiscord | Client} client - The Discord client.
 * @param {Guild | null} guild - The guild where the command is located.
 * @param {string} name - The name of the command.
 * @param {boolean} isGlobal - Whether the command is global.
 * @returns {string | null} The mention of the command.
 */
export default (client: ClientDiscord | Client, guild: Guild | null, name: string, isGlobal: boolean): string | null => {
  const globalCmd = client?.application?.commands.cache.find((cmd) => cmd.name === `${name}`);
  if (isGlobal) {
    return globalCmd?.id ?? null;
  } else {
    return guild?.commands.cache.find((cmd) => cmd.name === `${name}`)?.id ?? globalCmd?.id ?? null;
  }
};

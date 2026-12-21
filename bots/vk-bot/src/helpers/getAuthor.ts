import { User } from 'discord.js';
import { Command } from '~/types';

/**
 * Gets the identifier of the author of the command.
 *
 * @param {Command} command - The command for which you want to get the author ID.
 * @returns {User | null} Author ID or empty string if not found.
 */
export default (command: Command<'message'> | Command<'interaction'>): User | null => ('author' in command ? command.author : 'user' in command ? command.user : null);

/**
 * Format a ping command for Discord
 * @param {string} name - The name of the command.
 * @param {string} id - The ID of the command.
 * @returns {string} The formatted ping command.
 */
export default (name: string, id: string): string => `</${name}:${id}>`;

import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { Command } from '~/types';
import BaseDiscordCommands from '~/structures/BaseDiscordCommands';
import SendDiscord from '~/structures/SendDiscord';

class PingCommand extends BaseDiscordCommands {
  constructor() {
    super({
      data: new SlashCommandBuilder().setName('ping').setDescription(`Узнать текущий пинг бота`).setContexts([0, 1]).setDefaultMemberPermissions(3072),
      beforeExecute: [],
      settings: {
        guilds: [],
        aliases: [],
        devOnly: false,
        category: 'Main',
        isGlobalCommand: true,
        showInSlashCommands: true,
        isOnlyDM: false,
        isOnlyGuilds: true,
        isOnlySlash: false,
        isDisabled: false,
        hasAdminRights: false,
        hasModerRights: false,
        requiredClientPermissions: [],
        requiredUserPermissions: [],
        cooldown: 0,
        isDeferReply: true,
        isEphemeral: true
      }
    });
  }

  protected async cmd(command: Command<'anyCommand'>) {
    await SendDiscord.command(command, {
      embeds: [new EmbedBuilder().setColor(0xfefefe).addFields({ name: '🧻 Пинг бота', value: `**${command.client.ws.ping}** мс`, inline: true })]
    });
  }
}

export default new PingCommand();

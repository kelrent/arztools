import { Command } from '~/types/commands.types';
import { ContextMenuCommandInteraction, MessageFlags } from 'discord.js';
import { generateEmbedError } from '~/helpers/embeds';
import ClientDiscord from '~/structures/ClientDiscord';
import sendDiscord from '~/structures/SendDiscord';

export default async (command: Command<'context'>) => {
  const client = command.client as ClientDiscord;
  if (!(command instanceof ContextMenuCommandInteraction)) {
    return false;
  }

  const commandName = command.commandName;
  const baseCmd = client.getInteraction('contextMenus', commandName);

  if (!baseCmd) {
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: `Не удалось найти контекст меню **${commandName}**!`
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });

    return false;
  }

  if (command.inGuild()) {
    let guildsId: string[];

    if (typeof baseCmd.settings.guilds === 'function') {
      const result = await (baseCmd.settings.guilds as () => Promise<string[]>).call(command);
      guildsId = Array.isArray(result) ? result : [];
    } else if ('then' in baseCmd.settings.guilds) {
      const result = await baseCmd.settings.guilds;
      guildsId = Array.isArray(result) ? result : [];
    } else {
      guildsId = baseCmd.settings.guilds;
    }

    if (!Array.isArray(guildsId) || (guildsId.length !== 0 && !guildsId.includes(command.guildId))) {
      sendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: 'Данный контекст можно использовать только на определенных серверах!'
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
      return false;
    }
  }

  command.userdata.cmdName = commandName;
  command.userdata.contextMenu = baseCmd;

  return true;
};

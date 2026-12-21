import { Command } from '~/types/commands.types';
import { generateEmbedError } from '~/helpers/embeds';
import { MessageFlags } from 'discord.js';
import ClientDiscord from '~/structures/ClientDiscord';
import sendDiscord from '~/structures/SendDiscord';

export default async (command: Command<'select'>) => {
  if (!('isSelectMenu' in command)) {
    return false;
  }

  if (!command.isAnySelectMenu()) {
    return false;
  }

  const client = command.client as ClientDiscord;
  const selectName = command.customId;
  if (!selectName) {
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(client, {
          description: 'Не указано название меню, повторите данное действие позже.'
        })
      ]
    });
    return false;
  }

  if (command.userdata.executor?.bot) {
    return false;
  }

  const baseSelect = client.getInteraction('selectMenus', selectName);
  if (!baseSelect) {
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(client, {
          description: 'Данное меню не найдено в списке доступных меню в боте. Повторите данное действие позже.'
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return false;
  }

  if (command.inGuild()) {
    let guildsId: string[];

    if (typeof baseSelect.settings.guilds === 'function') {
      const result = await (baseSelect.settings.guilds as () => Promise<string[]>).call(command);
      guildsId = Array.isArray(result) ? result : [];
    } else if ('then' in baseSelect.settings.guilds) {
      const result = await baseSelect.settings.guilds;
      guildsId = Array.isArray(result) ? result : [];
    } else {
      guildsId = baseSelect.settings.guilds;
    }

    if (!Array.isArray(guildsId) || (guildsId.length !== 0 && !guildsId.includes(command.guildId))) {
      sendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: 'Данное меню можно использовать только на определенных серверах!'
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
      return false;
    }
  }

  command.userdata.selectmenu = baseSelect;

  return true;
};

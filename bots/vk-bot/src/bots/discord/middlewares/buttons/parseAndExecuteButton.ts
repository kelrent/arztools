import { Command } from '~/types/commands.types';
import { ButtonInteraction, MessageFlags } from 'discord.js';
import { generateEmbedError } from '~/helpers/embeds';
import ClientDiscord from '~/structures/ClientDiscord';
import sendDiscord from '~/structures/SendDiscord';

export default async (command: Command<'button'>) => {
  if (!(command instanceof ButtonInteraction)) {
    return false;
  }

  const client = command.client as ClientDiscord;
  const buttonName = command.customId.split(':')[0];
  if (!buttonName) {
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(client, {
          description: 'Не указано название кнопки, повторите данное действие позже.'
        })
      ]
    });
    return false;
  }

  if (command.userdata.executor?.bot) {
    return false;
  }

  const baseButton = client.getInteraction('buttons', buttonName);
  if (!baseButton) {
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(client, {
          description: 'Данная кнопка не найдена в списке доступных кнопок. Повторите данное действие позже.'
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return false;
  }

  if (command.inGuild()) {
    let guildsId: string[];

    if (typeof baseButton.settings.guilds === 'function') {
      const result = await (baseButton.settings.guilds as () => Promise<string[]>).call(command);
      guildsId = Array.isArray(result) ? result : [];
    } else if ('then' in baseButton.settings.guilds) {
      const result = await baseButton.settings.guilds;
      guildsId = Array.isArray(result) ? result : [];
    } else {
      guildsId = baseButton.settings.guilds;
    }

    if (!Array.isArray(guildsId) || (guildsId.length !== 0 && !guildsId.includes(command.guildId))) {
      sendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: 'Данную кнопку можно использовать только на определенных серверах!'
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
      return false;
    }
  }

  command.userdata.button = baseButton;

  return true;
};

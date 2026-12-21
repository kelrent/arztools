import { Command } from '~/types/commands.types';
import { MessageFlags, ModalSubmitInteraction } from 'discord.js';
import ClientDiscord from '~/structures/ClientDiscord';
import sendDiscord from '~/structures/SendDiscord';
import { generateEmbedError } from '~/helpers/embeds';

export default async (command: Command<'modal'>) => {
  if (!(command instanceof ModalSubmitInteraction)) {
    return false;
  }

  const client = command.client as ClientDiscord;
  const modalName = command.customId;
  if (!modalName) {
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(client, {
          description: 'Не указано название модального окна, повторите данное действие позже.'
        })
      ]
    });
    return false;
  }

  if (command.userdata.executor?.bot) {
    return false;
  }

  const baseModals = client.getInteraction('modals', modalName);
  if (!baseModals) {
    sendDiscord.command(command, {
      embeds: [
        generateEmbedError(client, {
          description: 'Данное модальное окно не найдено в списке доступных модальных окон. Повторите данное действие позже.'
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return false;
  }

  if (command.inGuild()) {
    let guildsId: string[];

    if (typeof baseModals.settings.guilds === 'function') {
      const result = await (baseModals.settings.guilds as () => Promise<string[]>).call(command);
      guildsId = Array.isArray(result) ? result : [];
    } else if ('then' in baseModals.settings.guilds) {
      const result = await baseModals.settings.guilds;
      guildsId = Array.isArray(result) ? result : [];
    } else {
      guildsId = baseModals.settings.guilds;
    }

    if (!Array.isArray(guildsId) || (guildsId.length !== 0 && !guildsId.includes(command.guildId))) {
      sendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: 'Данное модальное окно можно использовать только на определенных серверах!'
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
      return false;
    }
  }

  command.userdata.modals = baseModals;

  return true;
};

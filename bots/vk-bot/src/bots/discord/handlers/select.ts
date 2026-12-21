import { Command } from '~/types/commands.types';
import { MessageFlags } from 'discord.js';
import { generateEmbedError } from '~/helpers/embeds';
import ClientDiscord from '~/structures/ClientDiscord';
import checkCooldown from '~/helpers/checkCooldown';
import sendDiscord from '~/structures/SendDiscord';
import ClientError from '~/structures/ClientError';
import random from '~/helpers/random';

export default async (command: Command<'select'>) => {
  const client = command.client as ClientDiscord;
  if (!('isSelectMenu' in command)) {
    return;
  }

  if (!command.isAnySelectMenu()) {
    return;
  }

  if (!client.isLoadCommands) {
    await sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: 'Команды не загружены. Повторите попытку позже'
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return;
  }

  if (!command.userdata.selectmenu) {
    return;
  }

  const [isCooldownPassed, remainingTime] = checkCooldown(
    String(command.userdata.executor?.id),
    command.userdata.selectmenu.data.name,
    command.userdata.selectmenu?.settings.cooldown ?? 5
  );

  if (!isCooldownPassed) {
    await sendDiscord.command(command, {
      embeds: [
        generateEmbedError(command.client, {
          description: `Подождите ещё **${remainingTime.toFixed(1)}** секунд перед повторным использованием меню **${command.userdata.selectmenu.data.name}**`
        })
      ],
      flags: [MessageFlags.Ephemeral]
    });
    return;
  }

  try {
    await command.userdata.selectmenu?.execute(command);
  } catch (err: any) {
    if (err instanceof ClientError) {
      return await sendDiscord.command(command, {
        embeds: [
          generateEmbedError(client, {
            title: random<string>(['😥', '😔', '🤔', '⚠️', '⛔', '🚫']) + ' | ' + err.title,
            description: err.message
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
    } else {
      return await sendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: `Произошла ошибка при выполнении меню **${command.userdata.selectmenu.data.name}**`
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
    }
  }
};

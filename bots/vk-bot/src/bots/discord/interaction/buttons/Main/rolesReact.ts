import { Command } from '~/types';
import { ROLES_REACT_CONFIG } from '~/constants';
import { generateEmbedError, generateEmbedSuccess } from '~/helpers/embeds';
import BaseDiscordButtons from '~/structures/BaseDiscordButtons';
import SendDiscord from '~/structures/SendDiscord';
class RolesReact extends BaseDiscordButtons {
  constructor() {
    super({
      data: {
        name: 'rolesReact',
        description: 'Roles React'
      },
      beforeExecute: [],
      settings: {
        guilds: [],
        aliases: [],
        devOnly: false,
        category: 'Main',
        isGlobalCommand: true,
        showInSlashCommands: true,
        isOnlyDM: true,
        isOnlyGuilds: true,
        isOnlySlash: true,
        isDisabled: false,
        hasAdminRights: false,
        hasModerRights: false,
        requiredClientPermissions: [],
        requiredUserPermissions: [],
        cooldown: 5,
        isDeferReply: true,
        isEphemeral: true
      }
    });
  }
  protected async cmd(command: Command<'button'>): Promise<void> {
    if (!command.member || !command.guild) {
      return;
    }

    const value = command.customId.split(':')[1];

    if (!value) {
      await SendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: 'Не указано название кнопки, повторите данное действие позже.'
          })
        ]
      });
      return;
    }

    const config = ROLES_REACT_CONFIG.find((item) => item.name === value && item.channelId === command.channel?.id && item.guildId === command.guildId);
    if (!config) {
      await SendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: 'Данная кнопка не найдена в списке доступных кнопок. Повторите данное действие позже.'
          })
        ]
      });
      return;
    }

    const role = command.guild?.roles.cache.get(config.roleId);
    if (!role) {
      await SendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: 'Данная роль не найдена на сервере. Повторите данное действие позже.'
          })
        ]
      });
      return;
    }

    const member = command.guild.members.cache.get(command.user.id);
    if (!member) {
      await SendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: 'Данный пользователь не найден на сервере. Повторите данное действие позже.'
          })
        ]
      });
      return;
    }

    if (member.roles.cache.some((roles) => roles.id === role.id)) {
      await member.roles.remove(role);
      await SendDiscord.command(command, {
        embeds: [
          generateEmbedSuccess(command.client, {
            description: `Снял Вам роль ${role}`
          })
        ]
      });
      return;
    } else {
      await member.roles.add(role);
      await SendDiscord.command(command, {
        embeds: [
          generateEmbedSuccess(command.client, {
            description: `Выдал Вам роль ${role}`
          })
        ]
      });
      return;
    }
  }
}

export default new RolesReact();

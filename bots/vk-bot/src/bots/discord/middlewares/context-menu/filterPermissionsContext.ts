import { Command } from '~/types/commands.types';
import { generateEmbedError } from '~/helpers/embeds';
import { PERMISSIONS } from '~/constants';
import { GuildMember, PermissionFlagsBits } from 'discord.js';
import sendDiscord from '~/structures/SendDiscord';

export default (command: Command<'context'>) => {
  const commandInfo = command.userdata.contextMenu;
  const permissionsClient = commandInfo?.settings.requiredClientPermissions?.filter((permission: keyof typeof PermissionFlagsBits) => {
    return !command.guild?.members.me?.permissions.has(permission);
  });
  const permissionsUser = commandInfo?.settings.requiredUserPermissions?.filter((permission: keyof typeof PermissionFlagsBits) => {
    const member = command.member as GuildMember;
    return !member?.permissions.has(permission, true);
  });
  if (command.inGuild()) {
    if (permissionsClient && permissionsClient?.length !== 0) {
      sendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: `У меня нет необходимых прав для выполнения этого контекста.\nНедоступны следующие права: **${permissionsClient?.map((permission) => PERMISSIONS[permission]).join(', ')}**`
          })
        ]
      });
      return false;
    }

    if (permissionsUser && permissionsUser?.length !== 0) {
      sendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: `У Вас нет необходимых прав для выполнения этого контекста.\nНедоступны следующие права: **${permissionsUser?.map((permission) => PERMISSIONS[permission]).join(', ')}**`
          })
        ]
      });
      return false;
    }
  }

  return true;
};

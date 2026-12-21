import { Command } from '~/types';
import { generateEmbedError } from '~/helpers/embeds';
import { PERMISSIONS } from '~/constants';
import { GuildMember } from 'discord.js';
import sendDiscord from '~/structures/SendDiscord';
import formatPingCommandDiscord from '~/helpers/formatPingCommandDiscord';
import getCommandId from '~/helpers/getCommandId';

export default (command: Command<'anyCommand'>) => {
  const commandInfo = command.userdata.cmd;
  const permissionsClient = commandInfo?.settings.requiredClientPermissions?.filter((permission) => {
    return !command.guild?.members.me?.permissions.has(permission);
  });
  const permissionsUser = commandInfo?.settings.requiredUserPermissions?.filter((permission) => {
    const member = command.member as GuildMember;
    return !member?.permissions.has(permission, true);
  });

  const commandId = getCommandId(command.client, command.guild, `${command.userdata.cmdName}`, command.userdata.cmd?.settings.isGlobalCommand as boolean);

  if (command.inGuild()) {
    if (permissionsClient && permissionsClient?.length !== 0) {
      sendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: `У меня нет необходимых прав для выполнения команды ${commandId !== null ? formatPingCommandDiscord(`${command.userdata.cmdName}`, commandId) : command.userdata.cmdName}.\nНедоступны следующие права: **${permissionsClient?.map((permission) => PERMISSIONS[permission]).join(', ')}**`
          })
        ]
      });
      return false;
    }

    if (permissionsUser && permissionsUser?.length !== 0) {
      sendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: `У Вас нет необходимых прав для выполнения команды ${commandId !== null ? formatPingCommandDiscord(`${command.userdata.cmdName}`, commandId) : command.userdata.cmdName}.\nНедоступны следующие права: **${permissionsUser?.map((permission) => PERMISSIONS[permission]).join(', ')}**`
          })
        ]
      });
      return false;
    }
  }

  return true;
};

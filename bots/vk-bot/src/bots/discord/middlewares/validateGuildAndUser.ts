import { Command } from '~/types/commands.types';
import usersService from '~/services/users.service';
import guildService from '~/services/guild.service';

export default async (command: Command<'message'> | Command<'interaction'>) => {
  if (!command.userdata.executor || command.userdata.executor?.bot) {
    return false;
  }

  const promises = [];

  if (command.inGuild() && command.guild) {
    promises.push(guildService.initGuilds([{ id: command.guildId, name: command.guild.name }]));
  }

  promises.push(
    usersService.getUser({
      discordId: command.userdata.executor.id,
      discordTag: command.userdata.executor.tag
    })
  );

  await Promise.all(promises);

  return true;
};

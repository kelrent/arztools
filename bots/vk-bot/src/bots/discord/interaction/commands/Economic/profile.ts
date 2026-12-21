import { EmbedBuilder, GuildMember, SlashCommandBuilder } from 'discord.js';
import { Command, TValueArgs } from '~/types';
import BaseDiscordCommands from '~/structures/BaseDiscordCommands';
import SendDiscord from '~/structures/SendDiscord';
import usersService from '~/services/users.service';

class ProfileCommand extends BaseDiscordCommands {
  constructor() {
    super({
      data: new SlashCommandBuilder()
        .setName('profile')
        .setDescription(`Профиль пользователя`)
        .setContexts([0])
        .setDefaultMemberPermissions(3072)
        .addUserOption((option) => option.setName('user').setDescription('Пользователь').setRequired(false)),
      beforeExecute: [],
      settings: {
        guilds: [],
        aliases: [],
        devOnly: false,
        category: 'Economic',
        isGlobalCommand: true,
        showInSlashCommands: true,
        isOnlyDM: false,
        isOnlyGuilds: true,
        isOnlySlash: true,
        isDisabled: false,
        hasAdminRights: false,
        hasModerRights: false,
        requiredClientPermissions: [],
        requiredUserPermissions: [],
        cooldown: 0,
        isDeferReply: true,
        isEphemeral: false
      }
    });
  }

  protected async cmd(command: Command<'anyCommand'>, args: Record<string, TValueArgs>) {
    if (!['1139107728913080390', '1126056970235940894', '1126116497601855660'].includes(command.channelId)) {
      const options = {
        content: `Команда доступна в <#1139107728913080390>!`
      };
      await SendDiscord.command(command, options);

      return;
    }

    const { user } = args;
    const member = user as GuildMember | null;
    let infoUser;
    let infoTop: {
      message: number | null;
      voice: number | null;
      all: number | null;
    } = {
      message: 0,
      voice: 0,
      all: 0
    };

    if (member) {
      infoUser = await usersService.getUser({
        discordId: member.id,
        discordTag: member.user.tag
      });
    } else {
      infoUser = await usersService.getUser({
        discordId: command.userdata.executor?.id as string,
        discordTag: command.userdata.executor?.tag as string
      });
    }

    infoTop.message = await usersService.getTop('messageBalls', member ? member.id : (command.userdata.executor?.id as string));
    infoTop.voice = await usersService.getTop('voiceBalls', member ? member.id : (command.userdata.executor?.id as string));
    infoTop.all = await usersService.getAllTop(Number(infoUser.voiceBalls + infoUser.messageBalls));

    if (!infoUser) {
      const options = {
        content: `Пользователь не найден!`
      };
      await SendDiscord.command(command, options);
      return;
    }

    const allUsers = await usersService.getUsersCount();

    const options = {
      embeds: [
        new EmbedBuilder()
          .setColor(0x2f3136)
          .setTitle(`Профиль пользователя ${member ? member.user.username : command.userdata.executor?.username}`)
          .setThumbnail(
            member
              ? member.displayAvatarURL({ extension: 'png', size: 2048, forceStatic: false })
              : (command.userdata.executor?.displayAvatarURL({
                extension: 'png',
                size: 2048,
                forceStatic: false
              }) ?? null)
          )
          .setDescription(
            `## Количество баллов\n**Войс:** ${infoUser.voiceBalls.toFixed(1)}\n**Сообщения:** ${infoUser.messageBalls.toFixed(1)}\n**Всего:** ${(infoUser.messageBalls + infoUser.voiceBalls).toFixed(1)}\n## Место в топе\n**Войс:** ${infoTop.voice} место из **${allUsers}**\n**Сообщения:** ${infoTop.message} место из **${allUsers}**\n**За все баллы:** ${infoTop.all} место из **${allUsers}**`
          )
      ]
    };

    await SendDiscord.command(command, options);
  }
}

export default new ProfileCommand();

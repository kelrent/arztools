import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { Command, TValueArgs } from '~/types';
import BaseDiscordCommands from '~/structures/BaseDiscordCommands';
import SendDiscord from '~/structures/SendDiscord';
import usersService from '~/services/users.service';
import ClientError from '~/structures/ClientError';

class TopCommand extends BaseDiscordCommands {
  constructor() {
    super({
      data: new SlashCommandBuilder()
        .setName('top')
        .setDescription(`Вывод топа пользователь`)
        .setContexts([0])
        .setDefaultMemberPermissions(3072)
        .addSubcommand((subCommand) =>
          subCommand
            .setName('messages')
            .setDescription('Топ по сообщениям')
            .addNumberOption((option) => option.setName('page').setRequired(false).setDescription('Страница').setMinValue(1))
        )
        .addSubcommand((subCommand) =>
          subCommand
            .setName('voice')
            .setDescription('Топ по времени в войсе')
            .addNumberOption((option) => option.setName('page').setRequired(false).setDescription('Страница').setMinValue(1))
        )
        .addSubcommand((subCommand) =>
          subCommand
            .setName('all')
            .setDescription('Общий топ')
            .addNumberOption((option) => option.setName('page').setRequired(false).setDescription('Страница').setMinValue(1))
        ),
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

  getIndexPages(page: number) {
    let countElements = 10;
    return page * countElements - countElements;
  }

  async generateEmbed(page: number, count: number, type: 'messages' | 'voice' | 'all', start: number) {
    const current = await usersService.getTopLists(type, start);
    const text: {
      position: number;
      member_id: string;
      member_tag: string;
      voiceBalls: number;
      total: number;
      last_connection: Date | null;
      last_session: number;
      messageBalls: number;
      totalBalls: number;
    }[] = [];
    const resolveType = {
      messages: 'по сообщениям',
      voice: 'по времени в войсе',
      all: 'по всем баллам'
    };
    const embed = new EmbedBuilder()
      .setColor(0x2f3136)
      .setTitle(`Лидеры ${resolveType[type]}`)
      .setFooter({ text: `Страница ${page}/${Math.round(count / 10)}` });

    if (current.length === 0) {
      embed.setDescription(`Список данной страницы пустой`);
      return embed;
    }

    current.forEach((info, index) => {
      const position = start + index + 1;
      text.push({
        position,
        member_id: info.id,
        member_tag: info.username,
        voiceBalls: info.voiceBalls,
        total: info.total,
        last_connection: info.lastConnection,
        last_session: info.lastSession,
        messageBalls: info.messageBalls,
        totalBalls: info.totalBalls
      });
    });

    embed.setDescription(
      text
        .map(
          (info) =>
            `**${info.position}.** <@${info.member_id}> - ` +
            (type === 'messages'
              ? info.messageBalls.toFixed(1)
              : type === 'voice'
                ? info.voiceBalls.toFixed(1)
                : `**${info.totalBalls.toFixed(1)}** | Сообщения: **${info.messageBalls.toFixed(1)}** | Войс: **${info.voiceBalls.toFixed(1)}**`)
        )
        .join('\n')
    );

    return embed;
  }

  protected async cmd(command: Command<'anyCommand'>, args: Record<string, TValueArgs>) {
    if (!['1139107728913080390', '1126056970235940894', '1126116497601855660'].includes(command.channelId)) {
      const options = {
        content: `Команда доступна в <#1139107728913080390>!`
      };
      await SendDiscord.command(command, options);
      return;
    }

    const type = args['subcommand'] as 'messages' | 'voice' | 'all';
    let page = args['page'] as number | undefined;
    const count = await usersService.getUsersCount();

    if (!page) {
      page = 1;
    }

    if (page > Math.round(count / 10)) {
      throw new ClientError('Некорректно указана страница', 'Вы указали несуществующую страницу');
    }

    const options = {
      embeds: [await this.generateEmbed(page, count, type, this.getIndexPages(page))],
      components: [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId(`top:left:${type}:${command.userdata.executor?.id || command.userdata.executor?.id}:${this.getIndexPages(page)}:${page}`)
            .setDisabled(page === 1 ? true : false)
            .setEmoji(`⬅️`)
            .setStyle(ButtonStyle.Secondary),
          new ButtonBuilder()
            .setCustomId(`top:exit:${type}:${command.userdata.executor?.id || command.userdata.executor?.id}:${this.getIndexPages(page)}:${page}`)
            .setEmoji(`❌`)
            .setStyle(ButtonStyle.Secondary),
          new ButtonBuilder()
            .setCustomId(`top:next:${command.userdata.executor?.id || command.userdata.executor?.id}:${this.getIndexPages(page)}:${page}`)
            .setDisabled(page === Math.round(count / 10) ? true : false)
            .setEmoji(`➡️`)
            .setStyle(ButtonStyle.Secondary)
        )
      ],
      fetchReply: true
    };
    await SendDiscord.command(command, options);
  }
}

export default new TopCommand();

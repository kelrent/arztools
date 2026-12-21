import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { Command } from '~/types';
import { generateEmbedError } from '~/helpers/embeds';
import usersService from '~/services/users.service';
import BaseDiscordButtons from '~/structures/BaseDiscordButtons';
import SendDiscord from '~/structures/SendDiscord';

class TopButton extends BaseDiscordButtons {
  constructor() {
    super({
      data: {
        name: 'top',
        description: 'Топ пользователей'
      },
      beforeExecute: [],
      settings: {
        guilds: [],
        aliases: [],
        devOnly: false,
        category: 'Main',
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
        cooldown: 5,
        isDeferReply: false,
        isEphemeral: false
      }
    });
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

  getIndexPages(page: number) {
    let countElements = 10;
    return page * countElements - countElements;
  }

  protected async cmd(command: Command<'button'>): Promise<void> {
    if (!command.member || !command.guild) {
      return;
    }

    const infoButton = command.customId.split(':');

    const action = infoButton[1] as 'next' | 'left' | 'exit';
    const type = infoButton[2] as 'messages' | 'voice' | 'all';
    const userId = infoButton[3];
    let currentIndex = Number(infoButton[4]);
    let page = Number(infoButton[5]);

    if (userId !== command.user.id) {
      await SendDiscord.command(command, {
        embeds: [
          generateEmbedError(command.client, {
            description: 'Данное взаимодействие доступно только участнику, запросившему эту команду'
          })
        ]
      });
      return;
    }

    const count = await usersService.getUsersCount();
    if (action === 'next') {
      page += 1;
      currentIndex += 10;
    } else if (action === 'left') {
      page -= 1;
      currentIndex -= 10;
    } else if (action === 'exit') {
      await command.message.delete();
      return;
    }

    await command.update({
      embeds: [await this.generateEmbed(page, count, type, this.getIndexPages(page))],
      components: [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId(`buttons:top:left:${type}:${userId}`)
            .setDisabled(currentIndex === 0 ? true : false)
            .setEmoji(`⬅️`)
            .setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId(`buttons:top:exit:${type}:${userId}`).setEmoji(`❌`).setStyle(ButtonStyle.Secondary),
          new ButtonBuilder()
            .setCustomId(`buttons:top:next:${type}:${userId}`)
            .setDisabled(page === Math.round(count / 10) ? true : false)
            .setEmoji(`➡️`)
            .setStyle(ButtonStyle.Secondary)
        )
      ],
      withResponse: true
    });
  }
}

export default new TopButton();

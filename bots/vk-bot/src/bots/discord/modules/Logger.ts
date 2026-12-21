import {
  ActionRowBuilder,
  APIEmbed,
  AuditLogEvent,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Collection,
  EmbedData,
  Guild,
  GuildAuditLogsEntry,
  GuildBan,
  GuildBasedChannel,
  GuildChannel,
  GuildEmoji,
  GuildMember,
  GuildTextBasedChannel,
  Invite,
  Message,
  PermissionOverwrites,
  PermissionsString,
  Role,
  Snowflake,
  Sticker,
  VoiceChannel,
  VoiceState,
  PermissionFlagsBits,
  APIEmbedField
} from 'discord.js';
import { KeysTransfrom, PermissionFlagsBitsLogs, RolesChange, GuildConfigUpdate } from '~/types';
import * as discordTranscripts from 'discord-html-transcripts';
import { ExportReturnType } from 'discord-html-transcripts';
import { CHECK_EXPECT, COLORS, PERMISSIONS, REGIONS, VERIFICATION_LEVELS, EXPLICIT_CONTENT_LEVELS, CHANNEL_TYPES, CHANNEL_TYPES_CHANNEL_LOG } from '~/constants';
import { generateEmbed } from '~/helpers/embeds';
import { appendFileSync } from 'fs';
import { randomUUID as uuid } from 'crypto';
import * as Events from '../events';
import discord from '~/bots/discord';
import chunk from '~/helpers/chunk';
import BaseModule from '~/structures/BaseModule';
import logger from '~/logger';
import loggerService from '~/services/logger.service';

class Logger extends BaseModule {
  static name = 'Logger';
  static description = 'Модуль логов';

  constructor() {
    super({
      data: { name: Logger.name, description: Logger.description }
    });
  }

  static guildUpdateConfigs(guildId: string) {
    const getChannelName = (id: string, type: 'text' | 'voice') => {
      const channel = discord.channels.cache.get(id) as GuildChannel;
      return channel && ((type === 'text' && channel.isTextBased()) || (type === 'voice' && channel.isVoiceBased())) ? channel.name : 'Не найден';
    };

    return {
      verificationLevels: VERIFICATION_LEVELS,
      checkExempt: CHECK_EXPECT,
      explicitContentLevels: EXPLICIT_CONTENT_LEVELS,
      properties: {
        system_channel_id: {
          name: 'Канал системных сообщений',
          formatValue: (id: string) => getChannelName(id, 'text')
        },
        afk_timeout: {
          name: 'Время бездействия',
          formatValue: (timeout: number) => `${Number(timeout) / 60} минут`
        },
        default_message_notifications: {
          name: 'Изменение стандартных настроек уведомлений',
          formatValue: (notifications: 0 | 1) => (notifications === 0 ? 'Все сообщения' : 'Только упоминания')
        },
        afk_channel_id: {
          name: 'Смена канала бездействия',
          formatValue: (id: string) => getChannelName(id, 'voice')
        },
        name: { name: 'Изменение названия сервера' },
        region: { name: 'Изменение региона' },
        icon: {
          name: 'Изменение аватарки',
          formatValue: (icon: string) => (icon ? `[Ссылка](https://cdn.discordapp.com/icons/${guildId}/${icon}.jpg)` : 'Не найден')
        },
        verification_level: {
          name: 'Изменение уровня защиты сервера',
          formatValue: (level: 0 | 1 | 2 | 3 | 4) => VERIFICATION_LEVELS[level]
        },
        mfa_level: {
          name: 'Изменение требования 2FA',
          formatValue: (level: 0 | 1) => (level === 1 ? 'Включено' : 'Отключено')
        },
        explicit_content_filter: {
          name: 'Изменение статуса фильтрования нежелательного контента',
          formatValue: (filter: 0 | 1 | 2) => EXPLICIT_CONTENT_LEVELS[filter]
        },
        widget_disabled: {
          name: 'Изменение виджета',
          formatValue: (disabled: boolean) => (disabled ? 'Включено' : 'Отключено')
        },
        rules_channel_id: {
          name: 'Изменение канала для правил',
          formatValue: (id: string) => getChannelName(id, 'text')
        },
        public_updates_channel_id: {
          name: 'Изменение канала для новостей',
          formatValue: (id: string) => getChannelName(id, 'text')
        },
        preferred_locale: { name: 'Изменение локализации' },
        description: { name: 'Изменение описания сервера' }
      }
    };
  }

  static serializePermissionOverwrites(overwrites: Collection<Snowflake, PermissionOverwrites>) {
    const serialized: Record<Snowflake, Record<PermissionsString, boolean>> = {};
    overwrites.forEach((o) => {
      serialized[o.id] = o.allow.serialize();
    });
    return serialized;
  }

  static transformAuditLogEntry = (key: KeysTransfrom, before: boolean | number | string, after: boolean | number | string) => {
    const properties = {
      nsfw: {
        title: 'Изменение канала с возрастным ограничением',
        before: before ? 'Включен' : 'Отключен',
        after: after ? 'Включен' : 'Отключен'
      },
      topic: {
        title: 'Изменение тема канала',
        before: before || 'Не указан',
        after: after || 'Не указан'
      },
      rate_limit_per_user: {
        title: 'Изменение медленного режима',
        before: `${before} секунда(ы)`,
        after: `${after} секунды`
      },
      name: {
        title: 'Изменение названия',
        before,
        after
      },
      type: {
        title: 'Изменение типа канала',
        before: CHANNEL_TYPES[before as ChannelType],
        after: CHANNEL_TYPES[before as ChannelType]
      },
      bitrate: {
        title: 'Изменение битрейта',
        before: `${Number(before) / 1000} кбит/с`,
        after: `${Number(after) / 1000} кбит/с`
      },
      rtc_region: {
        title: 'Изменение региона',
        before: REGIONS[before as string] || `Автоматический`,
        after: REGIONS[after as string] || `Автоматический`
      },
      video_quality_mode: {
        title: 'Изменение режима качества видео',
        before: before === 1 ? 'Автоматический' : '720p',
        after: after === 1 ? 'Автоматический' : '720p'
      },
      user_limit: {
        title: 'Изменение лимита пользователей',
        before: before !== 0 ? before : `неограниченный`,
        after: after !== 0 ? after : `неограниченный`
      },
      nameOfKey: {
        title: 'Изменение название стикера',
        before,
        after
      },
      tags: {
        title: 'Изменение соответствующего эмодзи',
        before: `:${before}:`,
        after: `:${after}:`
      },
      description: {
        title: 'Изменение описания стикера',
        before,
        after
      },
      color: {
        title: 'Изменение цвета',
        before: `#${before?.toString(16)}`,
        after: `#${after?.toString(16)}`
      },
      mentionable: {
        title: 'Изменение упоминания',
        before: before ? `включено` : `отключено`,
        after: after ? `включено` : `отключено`
      },
      hoist: {
        title: 'Изменение отображения',
        before: before ? `включено` : `отключено`,
        after: after ? `включено` : `отключено`
      }
    };

    return (
      properties[key] || {
        title: `Неизвестный лог (${key})`,
        before,
        after
      }
    );
  };

  static sendLog(channels: Collection<string, GuildBasedChannel>, message = {}) {
    if (!channels) {
      return;
    }

    for (const channel of channels.values()) {
      if (channel.isTextBased()) {
        channel.send(message);
      }
    }
  }

  static async getUserCached(guild: Guild, userId: string) {
    let cachedUser = guild.members.cache.get(userId);
    try {
      if (!cachedUser) {
        cachedUser = await guild.members.fetch(userId);
      }
    } catch (err) {
      logger.error(err);
    }
    return cachedUser;
  }

  static findPermissionChanges(oldPermissions: PermissionFlagsBitsLogs, newPermissions: PermissionFlagsBitsLogs) {
    const changes = [];

    for (const permission in oldPermissions) {
      if (oldPermissions.hasOwnProperty(permission)) {
        if (oldPermissions[permission] !== newPermissions[permission]) {
          changes.push({ name: permission, change: newPermissions[permission] });
        }
      }
    }

    return changes;
  }

  static async messageDeleteLog(message: Message) {
    if (message.channel.type === ChannelType.DM || !message.guildId || !message.guild) {
      return;
    }

    const config = await loggerService.getConfig(message.guildId);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'MESSAGE_DELETE');

    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = message.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    if (message.partial || message.author.bot || (message.author.bot && message.embeds[0])) {
      return;
    }

    const cachedUser = await Logger.getUserCached(message.guild, message.author.id);
    if (!cachedUser) {
      return;
    }

    const embed = generateEmbed(message.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: message.client.user.username,
        iconURL: message.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: cachedUser.user.username + (cachedUser.nickname ? ` (${cachedUser.nickname})` : ''),
        iconURL: cachedUser.user.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      description: `Сообщение было удалено в <#${message.channel.id}>`
    });

    const messageContent = message.content ? (message.content.length > 1000 ? chunk(message.content, 1000) : [message.content]) : ['Отсутствует'];
    messageContent.forEach((chunk, i) => {
      embed.addFields([{ name: i === 0 ? 'Контент' : 'Продолжение', value: chunk }]);
    });

    if (message.attachments.size !== 0) {
      embed.addFields([{ name: 'Ссылка(-и) на вложение(-я)', value: message.attachments.map((m) => m.proxyURL).join('\n') }]);
    }

    if (message.stickers.size !== 0) {
      embed.addFields([{ name: 'Ссылка на стикер', value: message.stickers.map((m) => m.url).join('\n') }]);
    }

    embed.addFields([
      {
        name: 'Информация',
        value: `**Участник:** ${message.author} (${message.author.id})\n**Сообщение:** ${message.id}\n**Дата создания сообщения:** <t:${(message.createdTimestamp / 1000).toFixed(0)}:f>`
      }
    ]);

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async messageUpdateLog(message: Message, newMessage: Message) {
    if (message.channel.type === ChannelType.DM || newMessage.channel.type === ChannelType.DM || !message.inGuild() || !newMessage.inGuild()) {
      return;
    }

    const config = await loggerService.getConfig(message.guildId);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'MESSAGE_UPDATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = message.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    if (
      message.partial ||
      message.author.bot ||
      newMessage.author.bot ||
      (message.author.bot && message.embeds[0]) ||
      message.content === newMessage.content ||
      (!message.embeds && newMessage.embeds) ||
      !newMessage.content
    ) {
      return;
    }

    const cachedUser = await Logger.getUserCached(message.guild, message.author.id);
    if (!cachedUser) {
      return;
    }

    const embed = generateEmbed(message.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: message.client.user.username,
        iconURL: message.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${newMessage.author.username} ${cachedUser && cachedUser.nickname ? `(${cachedUser.nickname})` : ''}`,
        iconURL: cachedUser.user.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      description: `**${newMessage.author.username}** ${cachedUser && cachedUser.nickname ? `(${cachedUser.nickname})` : ''} обновил сообщение в ${CHANNEL_TYPES[newMessage.channel.type]} ${newMessage.channel}`
    });
    let secondMessageUpdatePayload;
    if (newMessage.content.length + message.content.length > 4000) {
      secondMessageUpdatePayload = JSON.parse(JSON.stringify(embed));
      embed.setDescription(
        `**${newMessage.author.username}** ${cachedUser && cachedUser.nickname ? `(${cachedUser.nickname})` : ''} обновил сообщение в ${CHANNEL_TYPES[newMessage.channel.type]} ${newMessage.channel}\n\n**Сейчас**:${newMessage.content.slice(0, 4000)}...`
      );
      secondMessageUpdatePayload.fields = [];
      delete secondMessageUpdatePayload.author;
      secondMessageUpdatePayload.description = `**Раньше:**\n${message.content}`;
      secondMessageUpdatePayload.fields.push({
        name: `Информация`,
        value: `**Участник:** ${newMessage.author} (${newMessage.author.id})\n**Сообщение:** ${newMessage.id}\n**Канал:** <#${newMessage.channel.id}> (${newMessage.channel.name})`
      });
    } else {
      const nowChunks = newMessage.content.length > 1000 ? chunk(newMessage.content, 1000) : [newMessage.content || 'Отсутствует'];
      const beforeChunks = message.content.length > 1000 ? chunk(message.content, 1000) : [message.content || 'Отсутствует'];

      beforeChunks.forEach((chunk, i) => {
        embed.addFields({
          name: i === 0 ? `Старое сообщение` : `Продолжение старого сообщения`,
          value: chunk ? chunk : `${message.channel.name}/${message.guild?.id}/${message.id}`
        });
      });

      nowChunks.forEach((chunk, i) => {
        embed.addFields({
          name: i === 0 ? `Новое сообщение` : `Продолжение нового сообщения`,
          value: chunk ? chunk : `${message.channel.name}/${message.guild?.id}/${message.id}`
        });
      });

      embed.addFields({
        name: `Информация`,
        value: `**Участник:** ${newMessage.author} (${newMessage.author.id})\n**Сообщение:** ${newMessage.id}\n**Канал:** <#${newMessage.channel.id}> (${newMessage.channel.name})`
      });
    }

    Logger.sendLog(channelsLog, {
      embeds: [embed],
      components: secondMessageUpdatePayload
        ? []
        : [
          new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel('Перейти к сообщению').setStyle(ButtonStyle.Link).setURL(`https://discord.com/channels/${newMessage.guild.id}/${newMessage.channel.id}/${newMessage.id}`)
          )
        ]
    });
    if (secondMessageUpdatePayload) {
      Logger.sendLog(channelsLog, {
        embeds: [secondMessageUpdatePayload],
        components: [
          new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel('Перейти к сообщению').setStyle(ButtonStyle.Link).setURL(`https://discord.com/channels/${newMessage.guild.id}/${newMessage.channel.id}/${newMessage.id}`)
          )
        ]
      });
    }
  }
  static async messageDeleteBulkLog(messages: Collection<Snowflake, Message>, channel: GuildTextBasedChannel) {
    const messageInfo = messages.first();
    if (messageInfo?.channel.type === ChannelType.DM || !messageInfo?.inGuild()) {
      return;
    }

    const config = await loggerService.getConfig(channel.guildId);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'MESSAGE_DELETE_BULK');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = channel.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const fileName = uuid();
    const transcript = await discordTranscripts.generateFromMessages(messages, channel, {
      returnType: ExportReturnType.Attachment,
      filename: `${fileName}.html`,
      saveImages: true,
      footerText: 'Сохранено {number} сообщений',
      poweredBy: false
    });

    await appendFileSync(`/home/sites/data/storage/logger/${fileName}.html`, transcript.attachment.toString());

    const embed = generateEmbed(channel.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: channel.client.user.username,
        iconURL: channel.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `Удалены сообщения`
      },
      description: `Сообщение(-я) было(-и) удалено(-ы) в канале <#${messageInfo.channelId}>. Подробности в https://storage.arztools.tech/logger/${fileName}.html`
    });

    Logger.sendLog(channelsLog, {
      embeds: [embed]
    });
    return;
  }

  static async userJoinVoiceLog(voiceState: VoiceState, voice: VoiceChannel) {
    const config = await loggerService.getConfig(voice.guildId);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'JOIN_VOICE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = voice.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const embed = generateEmbed(voice.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: voice.client.user.username,
        iconURL: voice.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${voiceState.member?.user.username} ${voiceState.member && voiceState.member.nickname ? `(${voiceState.member.nickname})` : ''}`,
        iconURL: voiceState.member?.user.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      description: `**${voiceState.member}** присоединился в голосовой канал **${voice.name}**`,
      fields: [
        { name: 'Канал', value: `<#${voice.id}> (${voice.name})` },
        {
          name: 'Информация',
          value: `**Участник:** ${voiceState.member} (${voiceState.id})\n**Канал:** ${voice} (${voice.id})`
        }
      ]
    });
    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async userLeftVoiceLog(voiceState: VoiceState, voice: VoiceChannel) {
    const config = await loggerService.getConfig(voice.guildId);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'LEFT_VOICE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = voice.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const embed = generateEmbed(voice.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: voice.client.user.username,
        iconURL: voice.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${voiceState.member?.user.username} ${voiceState.member && voiceState.member.nickname ? `(${voiceState.member.nickname})` : ''}`,
        iconURL: voiceState.member?.user.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      description: `**${voiceState.member}** покинул голосовой **${voice.name}**`,
      fields: [
        { name: 'Канал', value: `<#${voice.id}> (${voice.name})` },
        {
          name: 'Информация',
          value: `**Участник:** ${voiceState.member} (${voiceState.id})\n**Канал:** ${voice} (${voice.id})`
        }
      ]
    });
    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async userMoveVoiceLog(voiceState: VoiceState, oldVoice: VoiceChannel, newVoice: VoiceChannel) {
    const config = await loggerService.getConfig(oldVoice.guildId);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'MOVE_VOICE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = oldVoice.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const embed = generateEmbed(oldVoice.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: oldVoice.client.user.username,
        iconURL: oldVoice.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${voiceState.member?.user.username} ${voiceState.member && voiceState.member.nickname ? `(${voiceState.member.nickname})` : ''}`,
        iconURL: voiceState.member?.user.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      description: `**${voiceState.member}** переместился с **${oldVoice.name}** в **${newVoice.name}**`,
      fields: [
        { name: 'Предыдущий канал', value: `<#${oldVoice.id}> (${oldVoice.name})` },
        { name: 'Текущий канал', value: `<#${newVoice.id}> (${newVoice.name})` },
        {
          name: 'Информация',
          value: `**Участник:** ${voiceState.member} (${voiceState.id})\n**Текущий канал:** ${oldVoice} (${newVoice.id})\n**Предыдущий канал:** ${oldVoice} (${oldVoice.id})`
        }
      ]
    });
    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async userMuteVoiceLog(voiceState: VoiceState, voice: VoiceChannel) {
    const config = await loggerService.getConfig(voice.guildId);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'MUTE_VOICE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = voice.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const logs = await voice.guild.fetchAuditLogs({
      limit: 5,
      type: AuditLogEvent.MemberUpdate
    });

    if (!logs || !logs.entries) {
      return;
    }

    const embed: EmbedData | APIEmbed = {
      color: COLORS.Log,
      timestamp: new Date(),
      fields: [],
      description: undefined,
      footer: {
        icon_url: undefined,
        text: ''
      }
    };
    const log = logs.entries.find((e) => e.target?.id === voiceState.id && Date.now() - (Number(e.id) / 4194304 + 1420070400000) > 3000);
    if (!log) {
      return;
    }

    const user = log.executor;
    const fields: APIEmbedField[] = [];
    if (log.changes[0].key === 'mute') {
      if (log.changes[0].old) {
        fields.push(
          { name: 'Канал', value: `${voice} (${voice.name})` },
          { name: 'Действие', value: `Снятие мута` },
          {
            name: 'Информация',
            value: `**Участник:** ${voiceState.member} (${voiceState.member?.user.id})\n**Канал:** ${voice} (${voice.id})\n**Снял мут:** ${user} (${user?.id})`
          }
        );
        embed.description = `**${voiceState.member?.user.username}** был размучен в голосовой канале **(${voice.name})**`;
        embed.footer = {
          text: `${user?.username}`,
          icon_url: user?.displayAvatarURL({
            size: 2048,
            forceStatic: true,
            extension: 'png'
          })
        };
      } else {
        fields.push(
          { name: 'Канал', value: `${voice} (${voice.name})` },
          { name: 'Действие', value: `Выдача мута` },
          {
            name: 'Информация',
            value: `**Участник:** ${voiceState.member} (${voiceState.member?.id})\n**Канал:** ${voice} (${voice.id})\n**Выдал мут:** ${user} (${user?.id})`
          }
        );
        embed.description = `**${voiceState.member?.user.username}** был замьючен в голосовой канале **(${voice.name})**`;
        embed.footer = {
          text: `${user?.username}`,
          icon_url: user?.displayAvatarURL({
            size: 2048,
            forceStatic: true,
            extension: 'png'
          })
        };
      }
    } else if (log.changes[0].key === 'deaf') {
      if (log.changes[0].old) {
        fields.push(
          { name: 'Канал', value: `${voice} (${voice.name})` },
          { name: 'Действие', value: `Снятие заглушки` },
          {
            name: 'Информация',
            value: `**Участник:** ${voiceState.member} (${voiceState.member?.user.id})\n**Канал:** ${voice} (${voice.id})\n**Снял заглушку:** ${user} (${user?.id})`
          }
        );
        embed.description = `**${voiceState.member?.user.username}** был разглушен в голосовой канале **(${voice.name})**`;
        embed.footer = {
          text: `${user?.username}`,
          icon_url: user?.displayAvatarURL({
            size: 2048,
            forceStatic: true,
            extension: 'png'
          })
        };
      } else {
        fields.push(
          { name: 'Канал', value: `${voice} (${voice.name})` },
          { name: 'Действие', value: `Выдачи заглушки` },
          {
            name: 'Информация',
            value: `**Участник:** ${voiceState.member} (${voiceState.member?.user.id})\n**Канал:** ${voice} (${voice.id})\n**Выдал заглушку:** ${user} (${user?.id})`
          }
        );
        embed.description = `**${voiceState.member?.user.username}** был заглушен в голосовой канале **(${voice.name})**`;
        embed.footer = {
          text: `${user?.username}`,
          icon_url: user?.displayAvatarURL({
            size: 2048,
            forceStatic: true,
            extension: 'png'
          })
        };
      }
    }

    embed.fields = fields;

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }

  static async emojiDeleteLog(emoji: GuildEmoji) {
    const config = await loggerService.getConfig(emoji.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'EMOJI_DELETE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = emoji.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const logs = await emoji.guild.fetchAuditLogs({
      limit: 5,
      type: AuditLogEvent.EmojiDelete
    });
    if (!logs || !logs.entries) {
      return;
    }

    const log = logs.entries.find((e) => e.target?.id === emoji.id && Date.now() - (Number(e.id) / 4194304 + 1420070400000) < 3000);
    if (!log || !log.executor) {
      return;
    }

    const member = await Logger.getUserCached(emoji.guild, log.executor.id);
    const embed = generateEmbed(emoji.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: emoji.client.user.username,
        iconURL: emoji.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      thumbnail: { url: emoji.url },
      author: {
        name: `${log.executor.username} ${member && member.nickname ? `(${member.nickname})` : ''}`,
        iconURL: log.executor.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `Эмодзи был удален **(${emoji.name})**`,
      fields: [
        { name: 'Анимация', value: `${emoji.animated ? `Имеется` : `Отсутствует`}` },
        { name: 'Дата создания', value: `<t:${(new Date(emoji.createdTimestamp).getTime() / 1000).toFixed(0)}:f>` },
        {
          name: 'Информация',
          value: `**Удалил:** ${log.executor} (${log.executor.id})\n**Эмодзи:** ${emoji.name} (${emoji.id})`
        }
      ]
    });

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async emojiCreateLog(emoji: GuildEmoji) {
    const config = await loggerService.getConfig(emoji.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'EMOJI_CREATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = emoji.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const logs = await emoji.guild.fetchAuditLogs({
      limit: 5,
      type: AuditLogEvent.EmojiCreate
    });
    if (!logs || !logs.entries) {
      return;
    }

    const log = logs.entries.find((e) => e.target?.id === emoji.id && Date.now() - (Number(e.id) / 4194304 + 1420070400000) < 3000);
    if (!log || !log.executor) {
      return;
    }

    const member = await Logger.getUserCached(emoji.guild, log.executor.id);
    const embed = generateEmbed(emoji.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: emoji.client.user.username,
        iconURL: emoji.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      thumbnail: { url: emoji.url },
      author: {
        name: `${log.executor.username} ${member && member.nickname ? `(${member.nickname})` : ''}`,
        iconURL: log.executor.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `Эмодзи был создан **(${emoji.name})**`,
      fields: [
        { name: 'Название', value: `${emoji.name}` },
        { name: 'Анимация', value: `${emoji.animated ? `Имеется` : `Отсутствует`}` },
        { name: 'Дата создания', value: `<t:${(new Date(emoji.createdTimestamp).getTime() / 1000).toFixed(0)}:f>` },
        {
          name: 'Информация',
          value: `**Создал:** ${log.executor} (${log.executor.id})\n**Эмодзи:** ${emoji.name} (${emoji.id})`
        }
      ]
    });

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async emojiUpdateLog(emoji: GuildEmoji, newEmoji: GuildEmoji) {
    const config = await loggerService.getConfig(emoji.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'EMOJI_UPDATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = emoji.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const logs = await emoji.guild.fetchAuditLogs({
      limit: 5,
      type: AuditLogEvent.EmojiCreate
    });
    if (!logs || !logs.entries) {
      return;
    }

    const log = logs.entries.find((e) => e.target?.id === emoji.id && Date.now() - (Number(e.id) / 4194304 + 1420070400000) < 3000);
    if (!log || !log.executor) {
      return;
    }

    const member = await Logger.getUserCached(emoji.guild, log.executor.id);
    const embed = generateEmbed(emoji.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: emoji.client.user.username,
        iconURL: emoji.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      thumbnail: { url: emoji.url },
      author: {
        name: `${log.executor.username} ${member && member.nickname ? `(${member.nickname})` : ''}`,
        iconURL: log.executor.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `Эмодзи был обновлен **(${emoji.name})**`
    });

    if (emoji.name !== newEmoji.name) {
      embed.addFields([{ name: `Изменения название`, value: `Было: **${emoji.name}**\nСтало: **${newEmoji.name}**` }]);
    }

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }

  static async memberUpdateRoleAddLog(oldMember: GuildMember, newMember: GuildMember, log: GuildAuditLogsEntry<AuditLogEvent.MemberRoleUpdate>, addRole: Role | undefined) {
    const config = await loggerService.getConfig(oldMember.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'GUILD_MEMBER_UPDATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = newMember.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    if (!log || !log.executor || !addRole) {
      return;
    }

    const embed = generateEmbed(oldMember.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: oldMember.client.user.username,
        iconURL: oldMember.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${oldMember.user.username}`,
        iconURL: oldMember.user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `${oldMember} ${oldMember.user.username} ${oldMember.nickname ? `(${oldMember.nickname})` : ''} был обновлен`
    });

    const user = await Logger.getUserCached(oldMember.guild, log.executor.id);
    if (!user) {
      return;
    }

    embed
      .addFields([
        { name: 'Изменение ролей', value: `+ ${addRole}` },
        {
          name: 'Информация',
          value: `**Выдал:** ${user} (${user.id})\n**Пользователь:** ${oldMember} (${oldMember.id})`
        }
      ])
      .setColor(addRole.color)
      .setFooter({
        text: `${user.user.username}`,
        iconURL: user.user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      });
    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async memberUpdateRoleRemoveLog(
    oldMember: GuildMember,
    newMember: GuildMember,
    log: GuildAuditLogsEntry<AuditLogEvent.MemberUpdate, 'Update', 'User'> | undefined,
    removeRole: Role | undefined
  ) {
    const config = await loggerService.getConfig(oldMember.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'GUILD_MEMBER_UPDATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = newMember.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    if (!log || !log.executor || !removeRole) {
      return;
    }

    const embed = generateEmbed(oldMember.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: oldMember.client.user.username,
        iconURL: oldMember.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${oldMember.user.username}`,
        iconURL: oldMember.user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `${oldMember} ${oldMember.user.username} ${oldMember.nickname ? `(${oldMember.nickname})` : ''} был обновлен`
    });

    const user = await Logger.getUserCached(oldMember.guild, log.executor.id);
    if (!user) {
      return;
    }

    embed
      .addFields([
        { name: 'Изменение ролей', value: `- ${removeRole}` },
        {
          name: 'Информация',
          value: `**Снял:** ${user} (${user.id})\n**Пользователь:** ${oldMember} (${oldMember.id})`
        }
      ])
      .setColor(removeRole.color)
      .setFooter({
        text: `${user.user.username}`,
        iconURL: user.user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      });
    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async memberUpdateTimeoutRemoveLog(oldMember: GuildMember, newMember: GuildMember, log: GuildAuditLogsEntry<AuditLogEvent.MemberUpdate, 'Update', 'User'> | undefined) {
    const config = await loggerService.getConfig(oldMember.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'GUILD_MEMBER_UPDATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = newMember.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    if (!log || !log.executor) {
      return;
    }

    const embed = generateEmbed(oldMember.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: oldMember.client.user.username,
        iconURL: oldMember.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${oldMember.user.username}`,
        iconURL: oldMember.user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `${oldMember} ${oldMember.user.username} ${oldMember.nickname ? `(${oldMember.nickname})` : ''} был обновлен`
    });

    const user = await Logger.getUserCached(oldMember.guild, log.executor.id);
    if (!user) {
      return;
    }

    embed
      .addFields([
        {
          name: 'Снятие таймаута',
          value: `Срок был до <t:${(new Date(oldMember.communicationDisabledUntil || 0).getTime() / 1000).toFixed(0)}:f>`
        }
      ])
      .setFooter({
        text: `${user.user.username}`,
        iconURL: user.user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      });
    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async memberUpdateTimeoutAddLog(oldMember: GuildMember, newMember: GuildMember, log: GuildAuditLogsEntry<AuditLogEvent.MemberUpdate, 'Update', 'User'> | undefined) {
    const config = await loggerService.getConfig(oldMember.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'GUILD_MEMBER_UPDATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = oldMember.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    if (!log || !log.executor) {
      return;
    }

    const embed = generateEmbed(oldMember.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: oldMember.client.user.username,
        iconURL: oldMember.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${oldMember.user.username}`,
        iconURL: oldMember.user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `${oldMember} ${oldMember.user.username} ${oldMember.nickname ? `(${oldMember.nickname})` : ''} был обновлен`
    });

    const user = await Logger.getUserCached(oldMember.guild, log.executor.id);
    if (!user) {
      return;
    }

    embed
      .addFields([
        {
          name: 'Выдача таймаута',
          value: `Срок до <t:${(new Date(newMember.communicationDisabledUntil || 0).getTime() / 1000).toFixed(0)}:f> (${log.reason ?? 'Не указан'})`
        }
      ])
      .setFooter({
        text: `${user.user.username}`,
        iconURL: user.user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      });
    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async memberUpdateChangeNicknameLog(oldMember: GuildMember, newMember: GuildMember, log: GuildAuditLogsEntry<AuditLogEvent.MemberUpdate, 'Update', 'User'> | undefined) {
    const config = await loggerService.getConfig(oldMember.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'GUILD_MEMBER_UPDATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = oldMember.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    if (!log || !log.executor) {
      return;
    }

    const embed = generateEmbed(oldMember.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: oldMember.client.user.username,
        iconURL: oldMember.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${oldMember.user.username}`,
        iconURL: oldMember.user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `${oldMember} ${oldMember.user.username} ${oldMember.nickname ? `(${oldMember.nickname})` : ''} был обновлен`,
      fields: [
        {
          name: `Изменение никнейма`,
          value: `**Было:** ${oldMember.nickname ? oldMember.nickname : oldMember.user.username}\n**Стало:** ${newMember.nickname ? newMember.nickname : newMember.user.username}`
        },
        {
          name: `Информация`,
          value: `${log.executor.id === oldMember.id ? `**Изменил:** ${oldMember} (${oldMember.id})` : `**Изменил:** ${log.executor} (${log.executor.id})\n**Пользователь:** ${oldMember} (${oldMember.id})`}`
        }
      ]
    });

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }

  static async guildBanAddLog(ban: GuildBan) {
    const config = await loggerService.getConfig(ban.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'GUILD_BAN_ADD');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = ban.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const embed = generateEmbed(ban.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: ban.client.user.username,
        iconURL: ban.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${ban.user.username}`,
        iconURL: ban.user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `${ban.user.username} (${ban.user.id}) был заблокирован`
    });

    const actionStartedTime = new Date();
    setTimeout(async () => {
      const logs = await ban.guild.fetchAuditLogs({ limit: 10, type: AuditLogEvent.MemberBanAdd });
      if (!logs) {
        return;
      }

      const log = logs.entries.find((e) => e.targetId === ban.user.id && actionStartedTime.getTime() - new Date(Number(e.id) / 4194304 + 1420070400000).getTime() < 60000);
      if (!log) {
        return;
      }

      if (!log.executor) {
        return;
      }

      const perp = log.executor;
      let reason = 'Неизвестна';
      if (log.reason) {
        reason = log.reason;
      }

      embed.addFields(
        { name: `Причина`, value: `${reason}` },
        {
          name: `Информация`,
          value: `**Забанил:** ${perp ? `${perp} (${perp.id})` : 'Неизвестно'}\n**Пользователь:** ${ban.user} (${ban.user.id})`
        }
      );
      embed.setFooter({
        text: `${perp.username}`,
        iconURL: perp.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      });
      return Logger.sendLog(channelsLog, { embeds: [embed] });
    }, 3000);
  }
  static async guildBanRemoveLog(ban: GuildBan) {
    const config = await loggerService.getConfig(ban.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'GUILD_BAN_REMOVE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = ban.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const logs = await ban.guild.fetchAuditLogs({ limit: 10, type: AuditLogEvent.MemberBanRemove });
    if (!logs) {
      return;
    }

    const log = logs.entries.find((e) => e.targetId === ban.user.id && Date.now() - new Date(Number(e.id) / 4194304 + 1420070400000).getTime() < 3000);
    if (!log) {
      return;
    }

    if (!log.executor) {
      return;
    }

    const perp = log.executor;
    let reason = 'Неизвестно';
    if (log.reason) {
      reason = log.reason;
    }

    const embed = generateEmbed(ban.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: ban.client.user.username,
        iconURL: ban.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${ban.user.username}`,
        iconURL: ban.user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `${ban.user.username} (${ban.user.id}) был разблокирован`,
      fields: [
        { name: `Причина`, value: `${reason}` },
        {
          name: `Информация`,
          value: `**Разбанил:** ${perp ? `${perp} (${perp.id})` : 'Неизвестно'}\n**Пользователь:** ${ban.user} (${ban.user.id})`
        }
      ]
    });
    embed.setFooter({
      text: `${perp.username}`,
      iconURL: perp.displayAvatarURL({
        forceStatic: true,
        size: 2048,
        extension: 'png'
      })
    });

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async guildMemberAddLog(member: GuildMember) {
    const config = await loggerService.getConfig(member.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'GUILD_MEMBER_ADD');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = member.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const embed = generateEmbed(member.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: member.client.user.username,
        iconURL: member.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${member.user.username}`,
        iconURL: member.user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `${member} ${member.user.username} присоединился в Discord сервер`,
      fields: [
        { name: `Имя`, value: `${member.user.username} (${member.id}) ${member}` },
        { name: `Присоединился`, value: `<t:${(new Date(Date.now()).getTime() / 1000).toFixed(0)}:f>` },
        {
          name: `Возраст аккаунта`,
          value: `**${Math.floor((new Date().getTime() - member.user.createdTimestamp) / 86400000)}** дней`,
          inline: true
        },
        { name: `Количество участников`, value: `${member.guild.memberCount}`, inline: true }
      ]
    });
    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async guildMemberRemoveLog(member: GuildMember, log: GuildAuditLogsEntry<AuditLogEvent.MemberKick, 'Delete', 'User'> | undefined) {
    const config = await loggerService.getConfig(member.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'GUILD_MEMBER_REMOVE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = member.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const user = log?.executor;
    const embed = generateEmbed(member.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: member.client.user.username,
        iconURL: member.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${member.user.username}`,
        iconURL: member.user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `${member} ${member.user.username} ${log && Date.now() - (Number(log.id) / 4194304 + 1420070400000) < 3000 ? `был кикнут с Discord сервера` : `вышел с Discord сервера`}`,
      fields: [
        { name: `Присоединился`, value: `<t:${(new Date(Date.now()).getTime() / 1000).toFixed(0)}:f>` },
        {
          name: `Создан аккаунт`,
          value: `<t:${(new Date(member.user.createdTimestamp).getTime() / 1000).toFixed(0)}:f> (<t:${(new Date(member.user.createdTimestamp).getTime() / 1000).toFixed(0)}:R>)`
        },
        {
          name: `Роли`,
          value: `${member.roles.cache.size === 0 ? 'Отсутствуют' : member.roles.cache.map((role) => role).join(', ')}`
        },
        { name: `Количество участников`, value: `${member.guild.memberCount}` },
        {
          name: `Информация о пользователе`,
          value: `${log && Date.now() - (Number(log.id) / 4194304 + 1420070400000) < 3000 ? `**Кикнул:** ${user} (${user?.id})` : ''}**Пользователь:** ${member} (${member.user.id})`
        }
      ]
    });
    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async guildUpdateLog(guild: Guild) {
    const config = await loggerService.getConfig(guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'GUILD_UPDATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const embed = generateEmbed(guild.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: guild.client.user.username,
        iconURL: guild.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      description: `Сервер обновлен`
    });
    const logs = await guild.fetchAuditLogs({ limit: 1, type: AuditLogEvent.GuildUpdate });
    const log = logs.entries.first();
    if (!logs || !log || new Date().getTime() - new Date(Number(log.id) / 4194304 + 1420070400000).getTime() > 3000) {
      return;
    }

    const user = log.executor;
    if (!user) {
      return;
    }

    if (!log.changes[0]) {
      return;
    }

    if (!log.changes.length) {
      return;
    }

    const member = guild.members.cache.get(user.id);
    const guildLogInfo = Logger.guildUpdateConfigs(guild.id);
    log.changes.forEach((change) => {
      if (guildLogInfo.checkExempt.includes(change.key)) {
        const configInfo = guildLogInfo.properties[change.key as GuildConfigUpdate];
        let before = change.old as string | number | boolean;
        let after = change.new as string | number | boolean;
        if (configInfo && 'formatValue' in configInfo && before && after) {
          before = configInfo.formatValue(before as never);
          after = configInfo.formatValue(after as never);
        }

        embed.addFields([
          {
            name: configInfo.name,
            value: `**Было:** ${before}\n**Стало:** ${after}`
          }
        ]);
      }
    });

    embed.setAuthor({
      name: `${user.username} ${member && member.nickname ? `(${member.nickname})` : ''}`,
      iconURL: user.displayAvatarURL({
        forceStatic: true,
        size: 2048,
        extension: 'png'
      })
    });
    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }

  static async inviteCreateLog(invite: Invite) {
    if (!invite.guild) {
      return;
    }

    const guild = invite.client.guilds.cache.get(invite.guild.id);
    if (!guild) {
      return;
    }

    const config = await loggerService.getConfig(invite.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'INVITE_CREATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const logs = await guild
      .fetchAuditLogs({
        limit: 5,
        type: AuditLogEvent.InviteCreate
      })
      .catch(() => { });
    if (!logs) {
      return;
    }

    const log = logs.entries.first();
    if (!log) {
      return;
    }

    let channel_id;
    let max_uses;
    let temporary;
    for (const logInfo of log.changes) {
      if (logInfo.key === 'channel_id') channel_id = logInfo.new;

      if (logInfo.key === 'max_uses') max_uses = logInfo.new;

      if (logInfo.key === 'temporary') temporary = logInfo.new ? `Да` : `Нет`;
    }
    const user = log.executor;
    if (!user) {
      return;
    }

    const member = guild.members.cache.get(user.id);
    const embed = generateEmbed(invite.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: invite.client.user.username,
        iconURL: invite.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${invite.inviter?.username}`,
        iconURL: invite.inviter?.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `Приглашение было создано`,
      fields: [
        { name: `Ссылка на приглашение`, value: invite.url },
        { name: `Канал приглашения`, value: `${invite.channel} (${invite.channel?.id})` },
        { name: `Дата создания`, value: `<t:${(new Date(Date.now()).getTime() / 1000).toFixed(0)}:f>` },
        {
          name: `Информация`,
          value: `${Date.now() - (Number(log.id) / 4194304 + 1420070400000) < 3000 ? `**Создал:** ${member} (${member?.id})\n**Канал приглашения:** ${channel_id}\n**Максимальное кол-во использований:** ${max_uses}\n**Временное членство:** ${temporary}` : `**Создал:** неизвестно`}\n**Код приглашение:** ${invite.code}`
        }
      ]
    });

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async inviteDeleteLog(invite: Invite) {
    if (!invite.guild) {
      return;
    }

    const guild = invite.client.guilds.cache.get(invite.guild.id);
    if (!guild) {
      return;
    }

    const config = await loggerService.getConfig(invite.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'INVITE_DELETE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const logs = await guild
      .fetchAuditLogs({
        limit: 5,
        type: AuditLogEvent.InviteDelete
      })
      .catch(() => { });
    if (!logs) {
      return;
    }

    const log = logs.entries.first();
    if (!log) {
      return;
    }

    let inviter_id;
    let channel_id;
    let uses;
    let max_uses;
    let temporary;
    for (const logInfo of log.changes) {
      if (logInfo.key === 'inviter_id') inviter_id = logInfo.old;

      if (logInfo.key === 'channel_id') channel_id = logInfo.old;

      if (logInfo.key === 'uses') uses = logInfo.old;

      if (logInfo.key === 'max_uses') max_uses = logInfo.old;

      if (logInfo.key === 'temporary') temporary = logInfo.old ? `Да` : `Нет`;
    }
    const user = log.executor;
    if (!user) {
      return;
    }

    const member = guild.members.cache.get(user.id);
    const embed = generateEmbed(invite.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: invite.client.user.username,
        iconURL: invite.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${invite.inviter?.username}`,
        iconURL: invite.inviter?.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `Приглашение было создано`,
      fields: [
        { name: `Ссылка на приглашение`, value: invite.url },
        { name: `Канал приглашения`, value: `${invite.channel} (${invite.channel?.id})` },
        { name: `Дата создания`, value: `<t:${(new Date(Date.now()).getTime() / 1000).toFixed(0)}:f>` },
        {
          name: `Информация`,
          value: `${Date.now() - (Number(log.id) / 4194304 + 1420070400000) < 3000 ? `**Удалил:** ${member} (${member?.id})*Создатель:** ${inviter_id}\n**Канал приглашения:** ${channel_id}\n**Максимальное кол-во использований:** ${max_uses}\n**Использовано:** ${uses}\n**Временное членство:** ${temporary}` : `**Удалил:** неизвестно`}\n**Код приглашение:** ${invite.code}`
        }
      ]
    });

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }

  static async channelCreateLog(channel: GuildChannel) {
    const config = await loggerService.getConfig(channel.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'CHANNEL_CREATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = channel.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const embed = generateEmbed(channel.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: channel.client.user.username,
        iconURL: channel.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      description: `**${CHANNEL_TYPES_CHANNEL_LOG[channel.type] || 'Неизвестный канал'}** был создан <#${channel.id}>`,
      fields: [{ name: 'Название', value: channel.name }]
    });

    if (channel.permissionOverwrites.cache.size !== 0) {
      let index = 0;
      for (const [, overwrite] of channel.permissionOverwrites.cache) {
        const permUpdated: (keyof typeof PermissionFlagsBits)[] = [];
        const role = channel.guild.roles.cache.find((r) => r.id === overwrite.id);
        if (role) {
          const perms = overwrite.allow.serialize();
          if (role.name === '@everyone') {
            continue;
          }

          for (const [key, value] of Object.entries(perms)) {
            if (value) {
              permUpdated.push(key as keyof typeof PermissionFlagsBits);
            }
          }

          if (index === 10) {
            break;
          }

          index++;
          embed.addFields([
            {
              name: `${role?.name}`,
              value: `**Тип:** роль\n**Разрешенные права:** ${permUpdated.map((perm) => PERMISSIONS[perm]).join(', ')}`
            }
          ]);
        }
      }
    }

    const logs = await channel.guild
      .fetchAuditLogs({
        limit: 5,
        type: AuditLogEvent.ChannelCreate
      })
      .catch(() => { });
    if (!logs) {
      return;
    }

    const log = logs.entries.find((e) => e.target.id === channel.id);
    if (!log) {
      return;
    }

    const user = log.executor;
    if (!user) {
      return;
    }

    const member = channel.guild.members.cache.get(user.id);

    embed.setAuthor({
      name: `${user.username} ${member && member.nickname ? `(${member.nickname})` : ''}`,
      iconURL: user.displayAvatarURL({
        forceStatic: true,
        size: 2048,
        extension: 'png'
      })
    });
    embed.addFields({
      name: `Информация`,
      value: `**Создал:** ${new Date().getTime() - new Date(Number(log.id) / 4194304 + 1420070400000).getTime() > 3000 ? `${user} (${user.id})` : 'Неизвестно'}\n**Канал:** ${channel} (${channel.id})`
    });

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async channelDeleteLog(channel: GuildChannel) {
    const config = await loggerService.getConfig(channel.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'CHANNEL_DELETE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = channel.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const embed = generateEmbed(channel.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: channel.client.user.username,
        iconURL: channel.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      description: `**${CHANNEL_TYPES_CHANNEL_LOG[channel.type] || 'Неизвестный канал'}** был удален <#${channel.id}>`,
      fields: [
        { name: 'Название', value: channel.name },
        { name: 'Позиция', value: `${Number(channel.rawPosition)}` },
        { name: 'Дата создания', value: `<t:${(new Date(channel.createdTimestamp).getTime() / 1000).toFixed(0)}:f>` }
      ]
    });

    if (channel.permissionOverwrites.cache.size !== 0) {
      let index = 0;
      for (const [, overwrite] of channel.permissionOverwrites.cache) {
        const permUpdated: (keyof typeof PermissionFlagsBits)[] = [];
        const role = channel.guild.roles.cache.find((r) => r.id === overwrite.id);
        if (role) {
          const perms = overwrite.allow.serialize();
          if (role.name === '@everyone') {
            continue;
          }

          for (const [key, value] of Object.entries(perms)) {
            if (value) {
              permUpdated.push(key as keyof typeof PermissionFlagsBits);
            }
          }

          if (index === 10) {
            break;
          }

          index++;
          embed.addFields([
            {
              name: `${role?.name}`,
              value: `**Тип:** роль\n**Разрешенные права:** ${permUpdated.map((perm) => PERMISSIONS[perm]).join(', ')}`
            }
          ]);
        }
      }
    }

    const logs = await channel.guild
      .fetchAuditLogs({
        limit: 5,
        type: AuditLogEvent.ChannelCreate
      })
      .catch(() => { });
    if (!logs) {
      return;
    }

    const log = logs.entries.find((e) => e.target.id === channel.id);
    if (!log) {
      return;
    }

    const user = log.executor;
    if (!user) {
      return;
    }

    const member = channel.guild.members.cache.get(user.id);

    embed.setAuthor({
      name: `${user.username} ${member && member.nickname ? `(${member.nickname})` : ''}`,
      iconURL: user.displayAvatarURL({
        forceStatic: true,
        size: 2048,
        extension: 'png'
      })
    });
    embed.addFields({
      name: `Информация`,
      value: `**Удалил:** ${new Date().getTime() - new Date(Number(log.id) / 4194304 + 1420070400000).getTime() > 3000 ? `${user} (${user.id})` : 'Неизвестно'}\n**Канал:** ${channel} (${channel.id})`
    });

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async channelUpdateLog(oldChannel: GuildChannel, newChannel: GuildChannel) {
    if (!oldChannel.guild) {
      return;
    }

    if (oldChannel.position !== newChannel.position) {
      return;
    }

    const config = await loggerService.getConfig(oldChannel.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'CHANNEL_UPDATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = oldChannel.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const oldPermissions = Logger.serializePermissionOverwrites(oldChannel.permissionOverwrites.cache);
    const newPermissions = Logger.serializePermissionOverwrites(newChannel.permissionOverwrites.cache);
    let actionType = AuditLogEvent.ChannelOverwriteUpdate;
    if (Object.keys(newPermissions).length > Object.keys(oldPermissions).length) {
      actionType = AuditLogEvent.ChannelOverwriteCreate;
    } else if (Object.keys(newPermissions).length > Object.keys(newPermissions).length) {
      actionType = AuditLogEvent.ChannelOverwriteDelete;
    } else if (
      ('topic' in newChannel && newChannel.topic !== ('topic' in oldChannel && oldChannel.topic)) ||
      ('nsfw' in newChannel && newChannel.nsfw !== ('nsfw' in oldChannel && oldChannel.nsfw)) ||
      newChannel.name !== oldChannel.name ||
      ('rateLimitPerUser' in newChannel && newChannel.rateLimitPerUser !== ('rateLimitPerUser' in oldChannel && oldChannel.rateLimitPerUser)) ||
      ('rtcRegion' in newChannel && newChannel.rtcRegion !== ('rtcRegion' in oldChannel && oldChannel.rtcRegion)) ||
      ('videoQualityMode' in newChannel && newChannel.videoQualityMode !== ('videoQualityMode' in oldChannel && oldChannel.videoQualityMode)) ||
      ('userLimit' in newChannel && newChannel.userLimit !== ('userLimit' in oldChannel && oldChannel.userLimit))
    ) {
      actionType = AuditLogEvent.ChannelUpdate;
    }

    const logs = await oldChannel.guild.fetchAuditLogs({ limit: 5, type: actionType });
    if (!logs) {
      return;
    }

    const log = logs.entries.find((e) => e.targetId === oldChannel.id);
    if (!log) {
      return;
    }

    const user = log.executor;
    if (!user || user?.bot) {
      return;
    }

    const embed = generateEmbed(oldChannel.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: oldChannel.client.user.username,
        iconURL: oldChannel.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      description: `**${CHANNEL_TYPES_CHANNEL_LOG[oldChannel.type] || 'Неизвестный канал'}** был изменен <#${oldChannel.id}>`
    });

    if (actionType === 11) {
      for (const logType of log.changes) {
        const changes = Logger.transformAuditLogEntry(logType.key as KeysTransfrom, logType.old as boolean | number | string, logType.new as boolean | number | string);
        if (logType.key === 'topic' && logType.old === logType.new) {
          continue;
        }

        embed.addFields([{ name: changes.title, value: `**Было:** ${changes.before}\n**Стало:** ${changes.after}` }]);
      }

      embed.data.fields = embed.data.fields?.slice(0, 23);
      embed
        .setAuthor({
          name: `${user.username}`,
          iconURL: user.displayAvatarURL({
            forceStatic: true,
            size: 2048,
            extension: 'png'
          })
        })
        .addFields([
          {
            name: `Информция`,
            value: `**Изменил:** ${log && user ? `${user} (${user.id})` : 'Неизвестно'}\n**Канал:** ${oldChannel} (${oldChannel.id})`
          }
        ]);
      return Logger.sendLog(channelsLog, { embeds: [embed] });
    }
  }

  static async stickerCreateLog(sticker: Sticker) {
    if (!sticker.guild) {
      return;
    }

    const config = await loggerService.getConfig(sticker.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'STICKER_CREATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = sticker.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const logs = await sticker.guild
      .fetchAuditLogs({
        limit: 5,
        type: AuditLogEvent.StickerCreate
      })
      .catch(() => { });
    if (!logs) {
      return;
    }

    if (!logs) {
      return;
    }

    const log = logs.entries.find((e) => e.target.id === sticker.id);
    if (!log) {
      return;
    }

    const user = log.executor;
    if (!user) {
      return;
    }

    const member = sticker.guild.members.cache.get(user.id);
    const embed = generateEmbed(sticker.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: sticker.client.user.username,
        iconURL: sticker.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      thumbnail: {
        url: sticker.url
      },
      author: {
        name: `${user.username} ${member && member.nickname ? `(${member.nickname})` : ''}`,
        iconURL: user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `Стикер был создан **(${sticker.name})**`,
      fields: [
        { name: `Название стикера`, value: sticker.name },
        { name: `Описание стикера`, value: sticker.description || 'Не найден' },
        {
          name: `Соответствующее эмодзи`,
          value: sticker.tags && sticker.tags[0] ? `:${sticker.tags[0]}:` : `Не найден`
        },
        {
          name: `Информация`,
          value: `**Создал:** ${Date.now() - (Number(log.id) / 4194304 + 1420070400000) < 3000 ? `**Создал:** ${member} (${member?.id})` : 'неизвестно'}\n**Стикер:** ${sticker.name} (${sticker.id})`
        }
      ]
    });

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async stickerDeleteLog(sticker: Sticker) {
    if (!sticker.guild) {
      return;
    }

    const config = await loggerService.getConfig(sticker.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'STICKER_DELETE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = sticker.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const logs = await sticker.guild
      .fetchAuditLogs({
        limit: 5,
        type: AuditLogEvent.StickerDelete
      })
      .catch(() => { });
    if (!logs) {
      return;
    }

    if (!logs) {
      return;
    }

    const log = logs.entries.find((e) => e.target.id === sticker.id);
    if (!log) {
      return;
    }

    const user = log.executor;
    if (!user) {
      return;
    }

    const member = sticker.guild.members.cache.get(user.id);
    const embed = generateEmbed(sticker.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: sticker.client.user.username,
        iconURL: sticker.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      thumbnail: {
        url: sticker.url
      },
      author: {
        name: `${user.username} ${member && member.nickname ? `(${member.nickname})` : ''}`,
        iconURL: user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `Стикер был удален **(${sticker.name})**`,
      fields: [
        { name: `Название стикера`, value: sticker.name },
        { name: `Описание стикера`, value: sticker.description || 'Не найден' },
        {
          name: `Соответствующее эмодзи`,
          value: sticker.tags && sticker.tags[0] ? `:${sticker.tags[0]}:` : `Не найден`
        },
        {
          name: `Информация`,
          value: `**Удалил:** ${Date.now() - (Number(log.id) / 4194304 + 1420070400000) < 3000 ? `**Удалил:** ${member} (${member?.id})` : 'неизвестно'}\n**Стикер:** ${sticker.name} (${sticker.id})`
        }
      ]
    });

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async stickerUpdateLog(oldSticker: Sticker, newSticker: Sticker) {
    if (!oldSticker.guild || !newSticker.guild) {
      return;
    }

    const config = await loggerService.getConfig(oldSticker.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'STICKER_UPDATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = newSticker.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const logs = await oldSticker.guild
      .fetchAuditLogs({
        limit: 5,
        type: AuditLogEvent.StickerDelete
      })
      .catch(() => { });
    if (!logs) {
      return;
    }

    if (!logs) {
      return;
    }

    const log = logs.entries.find((e) => e.target.id === oldSticker.id);
    if (!log) {
      return;
    }

    const user = log.executor;
    if (!user) {
      return;
    }

    const member = oldSticker.guild.members.cache.get(user.id);
    const embed = generateEmbed(oldSticker.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: oldSticker.client.user.username,
        iconURL: oldSticker.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      thumbnail: {
        url: oldSticker.url
      },
      author: {
        name: `${user.username} ${member && member.nickname ? `(${member.nickname})` : ''}`,
        iconURL: user.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `Стикер был обновлен **(${oldSticker.name})**`
    });

    for (const logInfo of log.changes) {
      const changes = Logger.transformAuditLogEntry(logInfo.key as KeysTransfrom, logInfo.old as boolean | number | string, logInfo.new as boolean | number | string);
      embed.addFields([{ name: changes.title, value: `**Было:** ${changes.before}\n**Стало:** ${changes.after}` }]);
    }

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }

  static async roleCreateLog(role: Role) {
    const config = await loggerService.getConfig(role.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'ROLE_CREATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = role.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const logs = await role.guild
      .fetchAuditLogs({
        limit: 5,
        type: AuditLogEvent.RoleCreate
      })
      .catch(() => { });
    if (!logs) {
      return;
    }

    const log = logs.entries.find((e) => e.target?.id === role.id);
    if (!log) {
      return;
    }

    const user = log.executor;

    const embed = generateEmbed(role.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: role.client.user.username,
        iconURL: role.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${user?.username}`,
        iconURL: user?.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `Роль была создана **(${role.name})**`,
      fields: [
        { name: 'Название', value: `${role.name}` },
        {
          name: 'Информация',
          value: `**Создал:** ${!role.guild.members.cache.find((m) => m.user.username === role.name) ? `Автоматически создается по приглашению бота` : new Date().getTime() - new Date(Number(log.id) / 4194304 + 1420070400000).getTime() < 3000 ? `**Создал:** ${user} (${user?.id})` : 'Неизвестно'}\n**Роль:** ${role} (${role.id})`
        }
      ]
    });

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async roleDeleteLog(role: Role) {
    const config = await loggerService.getConfig(role.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'ROLE_DELETE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = role.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const logs = await role.guild
      .fetchAuditLogs({
        limit: 5,
        type: AuditLogEvent.RoleDelete
      })
      .catch(() => { });
    if (!logs) {
      return;
    }

    const log = logs.entries.find((e) => e.target?.id === role.id);
    if (!log) {
      return;
    }

    const user = log.executor;

    const embed = generateEmbed(role.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: role.client.user.username,
        iconURL: role.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${user?.username}`,
        iconURL: user?.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `Роль была удалена **(${role.name})**`,
      fields: [
        { name: 'Название', value: `${role.name}` },
        { name: 'Причина', value: log.reason ? log.reason : `Не найдена` },
        {
          name: 'Информация',
          value: `**Удалил:** ${new Date().getTime() - new Date(Number(log.id) / 4194304 + 1420070400000).getTime() < 3000 ? `${user} (${user?.id})` : 'Неизвестно'}\n**Роль:** ${role} (${role.id})`
        }
      ]
    });

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }
  static async roleUpdateLog(oldRole: Role, newRole: Role) {
    const config = await loggerService.getConfig(oldRole.guild.id);
    if (!config?.loggerConfig?.enabled) {
      return;
    }

    const events = config.loggerConfig.events;
    const event = events.find((e) => e.eventType === 'ROLE_UPDATE');
    if (!event || !event.enabled) {
      return;
    }

    if (event.channels.length === 0) {
      return;
    }

    const channelsLog = newRole.guild.channels.cache.filter((channel) => event.channels.includes(channel.id));

    if (!channelsLog.size) {
      return;
    }

    const logs = await oldRole.guild
      .fetchAuditLogs({
        limit: 5,
        type: AuditLogEvent.RoleUpdate
      })
      .catch(() => { });
    if (!logs) {
      return;
    }

    const log = logs.entries.find((e) => e.target?.id === oldRole.id);
    if (!log) {
      return;
    }

    const user = log.executor;

    const embed = generateEmbed(oldRole.client, {
      color: COLORS.Log,
      timestamp: new Date(),
      footer: {
        text: oldRole.client.user.username,
        iconURL: oldRole.client.user?.displayAvatarURL({
          size: 2048,
          forceStatic: true,
          extension: 'png'
        })
      },
      author: {
        name: `${user?.username}`,
        iconURL: user?.displayAvatarURL({
          forceStatic: true,
          size: 2048,
          extension: 'png'
        })
      },
      description: `Роль была обновлена **(${oldRole.name})**`
    });
    const changeRole = ['icon', 'unicodeEmoji', 'name', 'color', 'hoist', 'mentionable'];
    changeRole.forEach((prop: string) => {
      if (oldRole[prop as keyof RolesChange] !== newRole[prop as keyof RolesChange]) {
        const changes = Logger.transformAuditLogEntry(
          prop as KeysTransfrom,
          oldRole[prop as keyof RolesChange] as boolean | number | string,
          newRole[prop as keyof RolesChange] as boolean | number | string
        );
        embed
          .addFields([
            {
              name: changes.title,
              value: `**Было:** ${changes.before}\n**Стало:** ${changes.after}`
            }
          ])
          .setColor(prop === 'color' ? newRole.color : newRole.color);
      }
    });

    return Logger.sendLog(channelsLog, { embeds: [embed] });
  }

  override async cmd() {
    Events.MessageDeleteEvent.addCallback(Logger.messageDeleteLog);
    Events.MessageUpdateEvent.addCallback(Logger.messageUpdateLog);
    Events.MessageDeleteBulkEvent.addCallback(Logger.messageDeleteBulkLog);

    Events.VoiceStateUpdateEvent.addFunction('joinVoice', Logger.userJoinVoiceLog);
    Events.VoiceStateUpdateEvent.addFunction('leftVoice', Logger.userLeftVoiceLog);
    Events.VoiceStateUpdateEvent.addFunction('moveVoice', Logger.userMoveVoiceLog);
    Events.VoiceStateUpdateEvent.addFunction('muteVoice', Logger.userMuteVoiceLog);

    Events.RoleCreateEvent.addCallback(Logger.roleCreateLog);
    Events.RoleDeleteEvent.addCallback(Logger.roleDeleteLog);
    Events.RoleUpdateEvent.addCallback(Logger.roleUpdateLog);

    Events.EmojiCreateEvent.addCallback(Logger.emojiCreateLog);
    Events.EmojiDeleteEvent.addCallback(Logger.emojiDeleteLog);
    Events.EmojiUpdateEvent.addCallback(Logger.emojiUpdateLog);

    Events.StickerCreateEvent.addCallback(Logger.stickerCreateLog);
    Events.StickerDeleteEvent.addCallback(Logger.stickerDeleteLog);
    Events.StickerUpdateEvent.addCallback(Logger.stickerUpdateLog);

    Events.ChannelCreateEvent.addCallback(Logger.channelCreateLog);
    Events.ChannelDeleteEvent.addCallback(Logger.channelDeleteLog);
    Events.ChannelUpdateEvent.addCallback(Logger.channelUpdateLog);

    Events.InviteCreateEvent.addCallback(Logger.inviteCreateLog);
    Events.InviteDeleteEvent.addCallback(Logger.inviteDeleteLog);

    Events.GuildBanAddEvent.addCallback(Logger.guildBanAddLog);
    Events.GuildUpdateEvent.addCallback(Logger.guildUpdateLog);
    Events.GuildBanRemoveEvent.addCallback(Logger.guildBanRemoveLog);
    Events.GuildMemberAddEvent.addCallback(Logger.guildMemberAddLog);
    Events.GuildMemberRemoveEvent.addFunction(Logger.guildMemberRemoveLog);
    Events.GuildMemberUpdateEvent.addFunction('addRole', Logger.memberUpdateRoleAddLog);
    Events.GuildMemberUpdateEvent.addFunction('removeRole', Logger.memberUpdateRoleRemoveLog);
    Events.GuildMemberUpdateEvent.addFunction('timeoutAdd', Logger.memberUpdateTimeoutAddLog);
    Events.GuildMemberUpdateEvent.addFunction('timeoutRemove', Logger.memberUpdateTimeoutRemoveLog);
    Events.GuildMemberUpdateEvent.addFunction('changeNickname', Logger.memberUpdateChangeNicknameLog);
  }
}

export default new Logger();

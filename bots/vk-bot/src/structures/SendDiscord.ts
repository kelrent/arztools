import { Command, CommandType } from '~/types';
import {
  AutocompleteInteraction,
  BaseMessageOptions,
  ButtonInteraction,
  ChannelSelectMenuInteraction,
  CommandInteraction,
  DiscordAPIError,
  Guild,
  GuildChannel,
  InteractionEditReplyOptions,
  InteractionReplyOptions,
  MentionableSelectMenuInteraction,
  Message,
  MessageCreateOptions,
  MessagePayload,
  MessageReplyOptions,
  ModalBuilder,
  ModalSubmitInteraction,
  RoleSelectMenuInteraction,
  StringSelectMenuInteraction,
  UserSelectMenuInteraction
} from 'discord.js';
import logger from '~/logger';
import ClientError from './ClientError';
import discord from '~/bots/discord';
import noop from '~/helpers/noop';

class SendDiscord {
  public async channel(guild: Guild | undefined | null, channelId: string, message: string | MessagePayload | MessageCreateOptions) {
    if (!message) {
      throw new ClientError(`Ошибка при обработке`, `Содержание сообщения не может быть пустым`);
    }

    const channel = guild?.channels.cache.get(channelId) as GuildChannel | undefined;
    if (!channel || !channel.isTextBased()) {
      throw new ClientError(`Ошибка при отправке сообщения`, `Канал не является текстовым`);
    }

    try {
      return await channel.send(message);
    } catch (error) {
      logger.warn(`Error while sending message - Failed to send message to channel with ID ${channelId}`, error instanceof DiscordAPIError ? error.message : error);
      return false;
    }
  }

  public async user(guild: Guild | null, userId: string, message: string | MessagePayload | MessageCreateOptions) {
    if (!message) {
      throw new ClientError(`Ошибка при обработке`, `Содержание сообщения не может быть пустым`);
    }

    try {
      const user = await discord.users.fetch(userId);
      const dmChannel = await user.createDM();
      return await dmChannel.send(message);
    } catch (error) {
      logger.warn(`Error when sending message - Failed to send private message to user with ID ${userId}`, error instanceof DiscordAPIError ? error.message : error);
      return false;
    }
  }

  public async command<T extends CommandType = CommandType>(
    command:
      | Command<T>
      | ModalSubmitInteraction
      | ButtonInteraction
      | StringSelectMenuInteraction
      | UserSelectMenuInteraction
      | ChannelSelectMenuInteraction
      | MentionableSelectMenuInteraction
      | RoleSelectMenuInteraction,
    options: BaseMessageOptions | (InteractionReplyOptions & (string | MessagePayload | MessageReplyOptions))
  ) {
    if (
      command instanceof CommandInteraction ||
      command instanceof StringSelectMenuInteraction ||
      command instanceof UserSelectMenuInteraction ||
      command instanceof ChannelSelectMenuInteraction ||
      command instanceof MentionableSelectMenuInteraction ||
      command instanceof RoleSelectMenuInteraction ||
      command instanceof ButtonInteraction ||
      command instanceof ModalSubmitInteraction
    ) {
      return command.deferred ? command.editReply(options as InteractionEditReplyOptions) : command.replied ? command.followUp(options) : command.reply(options);
    } else {
      if (!(command instanceof AutocompleteInteraction)) {
        return command.reply(options);
      }
    }
  }

  public async react<T extends CommandType = CommandType>(
    command:
      | Command<T>
      | ModalSubmitInteraction
      | ButtonInteraction
      | StringSelectMenuInteraction
      | UserSelectMenuInteraction
      | ChannelSelectMenuInteraction
      | MentionableSelectMenuInteraction
      | RoleSelectMenuInteraction
      | Message,
    react: string
  ) {
    if ('react' in command) {
      return command.react(react).catch(noop);
    }

    if ('message' in command) {
      return command.message?.react(react).catch(noop);
    }
  }

  public async delete<T extends CommandType = CommandType>(
    command:
      | Command<T>
      | ModalSubmitInteraction
      | ButtonInteraction
      | StringSelectMenuInteraction
      | UserSelectMenuInteraction
      | ChannelSelectMenuInteraction
      | MentionableSelectMenuInteraction
      | RoleSelectMenuInteraction
      | Message,
    option?: { timeout?: number }
  ) {
    if ('message' in command) {
      if (option?.timeout) {
        setTimeout(() => {
          return command.message?.delete();
        }, option?.timeout);
      }

      return command.message?.delete();
    }

    if ('delete' in command) {
      if (option?.timeout) {
        setTimeout(() => {
          return command.delete();
        }, option?.timeout);
      }

      return command.delete();
    }
  }

  public async showModal(command: Command<'interaction'>, options: ModalBuilder) {
    if (
      command instanceof CommandInteraction ||
      command instanceof StringSelectMenuInteraction ||
      command instanceof UserSelectMenuInteraction ||
      command instanceof ChannelSelectMenuInteraction ||
      command instanceof MentionableSelectMenuInteraction ||
      command instanceof RoleSelectMenuInteraction ||
      command instanceof ButtonInteraction
    ) {
      if (command.deferred) {
        return command.editReply({ content: 'Вы не можете открыть модальное окно после ответа на команду.' });
      }

      if (command.replied) {
        return command.followUp({ content: 'Вы не можете открыть модальное окно после ответа на команду.' });
      }

      if (command.isMessageComponent()) {
        return command.showModal(options);
      }
    } else {
      throw new ClientError(`Ошибка при обработке`, `Команда не поддерживает модальные окна`);
    }
  }
}

export default new SendDiscord();

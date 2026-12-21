import { APIEmbed, Client, EmbedBuilder, EmbedData } from 'discord.js';
import { COLORS } from '~/constants';
import random from './random';
import ClientDiscord from '~/structures/ClientDiscord';

/**
 * Generate embed
 * @param client - Discord client
 * @param options - Embed options
 * @returns {EmbedBuilder}
 */
export const generateEmbed = (client: ClientDiscord | Client, options: EmbedData | APIEmbed): EmbedBuilder => {
  if (!options.footer) {
    options.footer = { text: `${client.user?.username}`, icon_url: client.user?.displayAvatarURL() };
  } else if (options.footer && !('iconURL' in options.footer || 'icon_url' in options.footer)) {
    options.footer = { text: options.footer.text, icon_url: client.user?.displayAvatarURL() };
  }

  return new EmbedBuilder(options);
};

/**
 * Generate embed for error
 * @param client - Discord client
 * @param options - Embed options
 * @returns
 */
export const generateEmbedError = (client: ClientDiscord | Client, options: EmbedData | APIEmbed): EmbedBuilder => {
  options.color = COLORS.Error;
  if (!options.title) {
    options.title = `${random<string>(['😥', '😔', '🤔', '⚠️', '⛔', '🚫'])} | Произошла ошибка`;
  }

  return new EmbedBuilder(options);
};

/**
 * Generate embed for success action
 * @param client - Discord client
 * @param options - Embed options
 * @returns {EmbedBuilder}
 */
export const generateEmbedSuccess = (client: ClientDiscord | Client, options: EmbedData | APIEmbed): EmbedBuilder => {
  if (!options.footer) {
    options.footer = {
      text: `${client.user?.username}`,
      icon_url: client.user?.displayAvatarURL({ size: 2048, forceStatic: false, extension: 'png' })
    };
  } else if (options.footer && !('iconURL' in options.footer || 'icon_url' in options.footer)) {
    options.footer = {
      text: options.footer.text,
      icon_url: client.user?.displayAvatarURL({ size: 2048, forceStatic: false, extension: 'png' })
    };
  }

  options.color = COLORS.Success;
  options.title = `${random<string>(['✅', '👍', '🎉', '🌟', '💯', '🆗'])} | Успешно выполнено`;
  return new EmbedBuilder(options);
};

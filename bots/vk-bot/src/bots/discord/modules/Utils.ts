import { Message } from 'discord.js';
import { inspect } from 'util';
import { generateEmbed, generateEmbedError } from '~/helpers/embeds';
import { Command } from '~/types';
import logger from '~/logger';
import { MessageCreateEvent } from '../events';
import BaseModule from '~/structures/BaseModule';
import discord from '~/bots/discord';

class Utils extends BaseModule {
  constructor() {
    super({
      data: { name: 'Utils', description: 'Utils' }
    });
  }

  static async eval(message: Command<'message'>) {
    if (process.env.NODE_ENV === 'development') {
      return;
    }

    if (!(message instanceof Message)) {
      return;
    }

    if (message.channel.id !== '1149068790072615045') {
      return;
    }

    if (discord.isDeveloper(message.author.id)) {
      try {
        let time = Date.now();
        // eslint-disable-next-line no-eval
        let result = await eval(message.content);
        if (typeof result !== 'string') {
          result = inspect(result, { depth: 0 });
        }

        message.reply({
          embeds: [
            generateEmbed(message.client, {
              color: 0x2f3136,
              title: `Успешно выполнено!`,
              description: `\`\`\`js\n${result}\`\`\``,
              footer: {
                text: `Тип: ${typeof result}\nВремя выполнения: ${Date.now() - time}`
              }
            })
          ]
        });
      } catch (error: any) {
        logger.error(error);
        const messageToString = message.content.length > 1024 ? `${message.content.substring(0, 1021)}...` : message.content;
        message.reply({
          embeds: [
            generateEmbedError(message.client, {
              title: 'Ошибка выполнения!',
              fields: [
                { name: 'Сообщение', value: messageToString, inline: true },
                { name: 'Ошибка', value: `\`\`\`xl\n${error.message}\`\`\``, inline: false }
              ]
            })
          ]
        });
      }
    }
  }

  override async cmd() {
    MessageCreateEvent.addCallback(Utils.eval);
  }
}

export default new Utils();

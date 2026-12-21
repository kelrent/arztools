import { Message, VoiceBasedChannel, VoiceState } from 'discord.js';
import { MessageCreateEvent, VoiceStateUpdateEvent } from '../events';
import logger from '~/logger';
import { Timer, Timers } from '~/structures/Timer';
import { ECONOMIC_CONFIG } from '~/constants';
import BaseModule from '~/structures/BaseModule';
import usersService from '~/services/users.service';

const cooldowns = new Map<string, number>();

class Ecomonic extends BaseModule {
  constructor() {
    super({
      data: { name: 'Ecomonic', description: 'Ecomonic' }
    });
  }

  static async coins(message: Message) {
    if (!(message instanceof Message)) {
      return;
    }

    if (message.author.bot || !message.guild) {
      return;
    }

    if (message.channel.id === '1117532103568007291') {
      if (message.content.length >= 5) {
        if (!cooldowns.has(message.author.id)) {
          await usersService.addCoins(message.author.id, message.guild.id, Number(ECONOMIC_CONFIG.defaultMessage * (ECONOMIC_CONFIG.isX ? ECONOMIC_CONFIG.XMessage : 0.1)));
          cooldowns.set(message.author.id, Date.now());
          setTimeout(() => {
            cooldowns.delete(message.author.id);
          }, 1000 * 5);
        }
      }
    }
  }

  override async cmd() {
    MessageCreateEvent.addCallback(Ecomonic.coins);
    VoiceStateUpdateEvent.addFunction('joinVoice', async (user: VoiceState, channel: VoiceBasedChannel) => {
      if (!channel?.guildId || !channel?.guild || !user.member) {
        return;
      }

      try {
        new Timers(`${user.id}-${channel.guild.id}`);
      } catch (err) {
        logger.error(err);
      }
    });
    VoiceStateUpdateEvent.addFunction('leftVoice', async (user: VoiceState, channel: VoiceBasedChannel) => {
      if (!channel?.guildId || !channel?.guild || !user.member) {
        return;
      }

      try {
        const timer = Timer.get(`${user.id}-${channel.guild.id}`);
        const userDatabase = await usersService.getUser({
          discordId: user.id,
          discordTag: user.member?.user.tag
        });
        if (timer) {
          if (timer.state === 'paused') {
            timer.resume();
          }

          timer.stop();

          await usersService.saveTimeVoiceActivity(userDatabase.id, channel.guildId, timer.activity() || 0);
        } else {
          logger.warn(`Не удалось сохранить таймер: ${user.member?.user.tag} - ${user.id}, сервер: ${channel.guild.name}`);
        }
      } catch (err) {
        logger.error(err);
      }
    });

    VoiceStateUpdateEvent.addFunction('muteGlobalVoice', async (user: VoiceState, channel: VoiceBasedChannel) => {
      if (!channel?.guildId || !channel?.guild || !user.member) {
        return;
      }

      try {
        const timer = Timer.get(`${user.id}-${channel.guild.id}`);
        if (timer) {
          if (timer.state === 'paused') {
            timer.resume();
          } else {
            timer.pause();
          }
        } else {
          const newTimer = new Timers(`${user.id}-${channel.guild.id}`);

          newTimer.pause();
        }
      } catch (err) {
        logger.error(err);
      }
    });

    VoiceStateUpdateEvent.addFunction('unMuteGlobalVoice', async (user: VoiceState, channel: VoiceBasedChannel) => {
      if (!channel?.guildId || !channel?.guild || !user.member) {
        return;
      }

      try {
        const timer = Timer.get(`${user.id}-${channel.guild.id}`);
        if (timer) {
          if (timer.state === 'paused') {
            timer.resume();
          } else {
            timer.pause();
            timer.resume();
          }
        } else {
          const newTimer = new Timers(`${user.id}-${channel.guild.id}`);

          newTimer.pause();
        }
      } catch (err) {
        logger.error(err);
      }
    });
  }
}

export default new Ecomonic();

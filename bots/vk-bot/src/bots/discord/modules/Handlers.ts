import BaseModule from '~/structures/BaseModule';
import { InteractionCreateEvent, MessageCreateEvent, ThreadCreateEvent, GuildMemberUpdateEvent } from '../events';
import { AutocompleteHandler, ButtonsHandler, ContextHandler, MessageHandler, ModalsHandler, SelectHandler } from '../handlers';
import { ChannelType, Message, GuildMember, Role, AuditLogEvent, GuildAuditLogsEntry } from 'discord.js';
import { Command } from '~/types';
import logger from '~/logger';
import usersService from '~/services/users.service';
import authService from '~/services/auth.service';
import toolsBadge from '~/helpers/toolsBadge';

const ARZTOOLS_GUILD_ID = '1117532103568007288';
const TESTERS_ROLE_IDS = {
  arz: '1131588904160612502',
  rod: '1280209104698343566'
};

class Handlers extends BaseModule {
  constructor() {
    super({
      data: { name: 'Handlers', description: 'Обработчики событий' }
    });
  }

  static TAGS = {
    REVIEWED: 'Рассмотрено',
    PROCESS: 'На рассмотрении'
  };

  static async closeTicket(message: Message) {
    if (message.author.bot || !message.member || !message.guild || !message.channel.isThread()) {
      return;
    }

    const starterMessage = await message.channel.fetchStarterMessage();
    if (!starterMessage) {
      return;
    }

    const isAdmin = message.member.permissions.has('Administrator');
    const isTopicStarter = starterMessage.author.id === message.author.id;
    if (!isAdmin && !isTopicStarter) {
      return;
    }

    if (message.content == '!') {
      try {
        const parent = message.channel.parent;
        if (!parent || parent.type !== ChannelType.GuildForum) return;

        const tagAdd = parent.availableTags.find((t) => t.name === Handlers.TAGS.REVIEWED);
        const tagRemove = parent.availableTags.find((t) => t.name === Handlers.TAGS.PROCESS);

        let appliedTags = [...message.channel.appliedTags];
        if (tagRemove) {
          appliedTags = appliedTags.filter((id) => id !== tagRemove.id);
        }

        if (tagAdd && !appliedTags.includes(tagAdd.id)) {
          appliedTags.push(tagAdd.id);
        }

        await message.delete();
        await message.channel.send(`🔒 ${starterMessage.author}, тема закрыта и помечена как решённая!`);
        await message.channel.setAppliedTags(appliedTags);
        await message.channel.setLocked(true);
        await message.channel.setArchived(true);

        logger.log(`🔒 Тема "${message.channel.name}" закрыта пользователем ${message.author.tag}`);
      } catch (error) {
        logger.error(`❌ Ошибка при закрытии темы (${message.channel.id}):`, error);
      }
    }
  }

  static async validateUsersMentions(message: Command<'message'>) {
    if (!(message instanceof Message)) {
      return;
    }

    const mentionRegex = /<@!(\d+)>|<@(\d+)>/g;
    const matches = [...message.content.matchAll(mentionRegex)];
    const usersId = [...new Set(matches.map((match) => match[1] || match[2]).filter(Boolean))];
    const promise = [];
    for (const userId of usersId) {
      const member = message.guild?.members.cache.get(userId);
      if (!member) {
        continue;
      }

      if (member.user.bot) {
        continue;
      }

      promise.push(usersService.getUser({ discordId: userId, discordTag: member.user.tag }));
    }

    await Promise.all(promise);
  }

  static async syncTesterRole(
    oldMember: GuildMember,
    newMember: GuildMember,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _log: GuildAuditLogsEntry<AuditLogEvent.MemberRoleUpdate> | undefined,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _role: Role | undefined
  ) {
    try {
      if (oldMember.guild.id !== ARZTOOLS_GUILD_ID) {
        return;
      }

      const testerRoleIds = Object.values(TESTERS_ROLE_IDS);
      const oldRoleIds = oldMember.roles.cache.map((r) => r.id);
      const newRoleIds = newMember.roles.cache.map((r) => r.id);
      const oldTesterRoles = oldRoleIds.filter((id) => testerRoleIds.includes(id));
      const newTesterRoles = newRoleIds.filter((id) => testerRoleIds.includes(id));

      const toolsAuth = await authService.findUser(newMember.id);
      if (!toolsAuth || !toolsAuth.vk_id) {
        return;
      }

      if (oldTesterRoles.length === 0 && newTesterRoles.length > 0) {
        const result = await toolsBadge('add', toolsAuth.vk_id, 5);
        if (result === -1) {
          logger.error(`Ошибка при выдаче значка тестера для пользователя ${toolsAuth.vk_id} (Discord: ${newMember.id})`);
        } else {
          logger.log(`Значок тестера выдан для пользователя ${toolsAuth.vk_id} (Discord: ${newMember.id}) в связи с получением роли тестера`);
        }
      } else if (oldTesterRoles.length > 0 && newTesterRoles.length === 0) {
        const result = await toolsBadge('remove', toolsAuth.vk_id, 5);
        if (result === -1) {
          logger.error(`Ошибка при снятии значка тестера для пользователя ${toolsAuth.vk_id} (Discord: ${newMember.id})`);
        } else {
          logger.log(`Значок тестера снят для пользователя ${toolsAuth.vk_id} (Discord: ${newMember.id}) в связи с потерей роли тестера`);
        }
      }
    } catch (error) {
      logger.error(`Ошибка в syncTesterRole для пользователя ${newMember.id}:`, error);
    }
  }

  override async cmd() {
    MessageCreateEvent.addCallback(MessageHandler);
    MessageCreateEvent.addCallback(Handlers.closeTicket);
    MessageCreateEvent.addCallback(Handlers.validateUsersMentions);
    InteractionCreateEvent.addCallback(MessageHandler);
    InteractionCreateEvent.addCallback(ButtonsHandler);
    InteractionCreateEvent.addCallback(ModalsHandler);
    InteractionCreateEvent.addCallback(SelectHandler);
    InteractionCreateEvent.addCallback(AutocompleteHandler);
    InteractionCreateEvent.addCallback(ContextHandler);
    GuildMemberUpdateEvent.addFunction('addRole', Handlers.syncTesterRole);
    GuildMemberUpdateEvent.addFunction('removeRole', Handlers.syncTesterRole);
    ThreadCreateEvent.addCallback(async (thread) => {
      try {
        if (thread.parent?.type !== ChannelType.GuildForum) return;

        const tagProcess = thread.parent.availableTags.find((t) => t.name === Handlers.TAGS.PROCESS);
        if (tagProcess && !thread.appliedTags.includes(tagProcess.id)) {
          await thread.setAppliedTags([...thread.appliedTags, tagProcess.id]);
        }

        await new Promise((r) => setTimeout(r, 1000));

        const starterMessage = await thread.fetchStarterMessage();
        if (starterMessage) {
          await thread.send(
            [
              `📌 ${starterMessage.author}, ваш вопрос передан разработчикам!`,
              'Вы получите ответ в течение 7 дней (обычно быстрее)',
              '',
              '❔ Если вы передумали или уже решили вопрос, то можете вручную закрыть тему, написав восклицательный знак (`!`)'
            ].join('\n')
          );
        }

        logger.log(`📂 Создана новая тема: "${thread.name}" (${thread.id})`);
      } catch (error) {
        logger.error(`❌ Ошибка при создании темы (${thread.id}):`, error);
      }
    });
  }
}

export default new Handlers();

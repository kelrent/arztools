import { MessageContext, APIError, getRandomId } from 'vk-io';
import { USER_BOT_ID, VK_CHAT_TECH_ASSIST } from '~/envs';
import { TechAdmin, TechAdminLabels, TTechConference } from '~/types/tech.types';
import { Project } from '@generated/prisma';
import logger from '~/logger';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import techadminsService from '~/services/techadmins.service';
import pingUser from '~/helpers/pingUser';
import vk from '~/bots/vk';
import wait from '~/helpers/wait';
import muteUserVK from '~/helpers/muteUserVK';
import emojiNumber from '~/helpers/emojiNumber';

class MakeTechCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'maketech', description: 'Добавить/обновить/снять администратора в тех. разделе' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 5,
        typeAccess: 'tech',
        aliases: ['addtex'],
        devOnly: false,
        category: 'Tech',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  async kickFromConferences(memberId: number, conferences: TTechConference[]) {
    const text: string[] = [];

    if (!conferences.length) {
      text.push('- Нет');
    } else {
      for (const conference of conferences) {
        const pid = conference.peerUserId - 2_000_000_000;
        const bid = conference.peerId - 2_000_000_000;

        if (!conference.peerUserId) {
          text.push(`🟥 Беседа: "${conference.name} [№${bid}] | Не найдена (ID в бд: ${conference.id})`);
          continue;
        }

        try {
          if (text.length > 0) {
            await wait(1000);
          }

          await vk.userBot.api.messages.removeChatUser({ chat_id: pid, user_id: memberId });
          text.push(`✅ Беседа: "${conference.name}" [№${bid}] | Успешно кикнут`);
        } catch (error: any) {
          if (error instanceof APIError) {
            if (error.message.includes("User not found in chat")) {
              text.push(`✅ Беседа: "${conference.name}" [№${bid}] | Нет в беседе`);
              continue;
            }
          }

          text.push(`🟥 Беседа: "${conference.name}" [№${bid}] | Не кикнут: ${error.message ?? "Неизвестная ошибка"}`);
          logger.warn(error);
        }
      }
    }

    return text;
  }

  async addToConferences(memberId: number, conferences: TTechConference[]) {
    const text: string[] = [];

    if (!conferences.length) {
      text.push('- Нет');
    } else {
      for (const conference of conferences) {
        const pid = conference.peerUserId - 2_000_000_000;
        const bid = conference.peerId - 2_000_000_000;

        if (!conference.peerUserId) {
          text.push(`🟥 Беседа: "${conference.name} [№${bid}] | Не найдена (ID в бд: ${conference.id})`);
          continue;
        }

        try {
          if (text.length > 0) {
            await wait(1000);
          }

          await vk.userBot.api.messages.addChatUser({
            chat_id: pid,
            user_id: memberId,
            visible_messages_count: 250
          });

          text.push(`✅ Беседа: "${conference.name}" | Успешно добавлен`);

          if (conference.needMute) {
            await wait(1000);
            const muteResult = await muteUserVK(conference.peerId, memberId);
            if (muteResult.success) {
              text.push(`✅ Беседа: "${conference.name}" | Установлено право ReadOnly`);
            } else {
              text.push(`🟥 Беседа: "${conference.name}" [№${pid} | ${bid}] | Не удалось выдать запрет писать: ${muteResult.error}`);
            }
          }
        } catch (error: any) {
          if (error instanceof APIError) {
            if (error.message.includes('user already in')) {
              text.push(`✅ Беседа: "${conference.name}" [№${bid}] | Уже есть в беседе`);
              continue;
            }

            if (error.code === 9) {
              text.push(`🟥 Беседа: "${conference.name}" [№${bid}] | Не добавлен: Возможно, пользователь не добавил в друзья @id${USER_BOT_ID} (бота)`);
              continue;
            }

            if (error.message.includes(`can't add this user`)) {
              text.push(
                `🟥 Беседа: "${conference.name}" [№${bid}] | Не добавлен: Пользователь отключил возможность добавления в беседы или не состоит в друзьях у ${await pingUser(USER_BOT_ID)}`
              );
              continue;
            }
          }

          text.push(`🟥 Беседа: "${conference.name}" [№${bid}] | Не добавлен: ${error.message}`);
          logger.warn(error);
        }
      }
    }

    return text;
  }

  async getConferencesToRemove(oldAccess: number, newAccess: number, oldProject: Project, newProject: Project) {
    const conferences = await techadminsService.getConferences(0, oldProject);

    if ((newAccess === 4 || newAccess === 5) && oldProject === newProject) {
      return conferences.filter((conf) => (conf.type === oldProject || conf.type === 'ALL') && !conf.name.includes('Общая конференция'));
    }

    if ((oldAccess === 4 || oldAccess === 5) && oldProject === newProject && newAccess < oldAccess) {
      return conferences.filter((conf) => (conf.type === oldProject || conf.type === 'ALL') && conf.access.includes(oldAccess) && !conf.access.includes(newAccess));
    }

    if (oldProject === newProject) {
      return conferences.filter((conf) => (conf.type === oldProject || conf.type === 'ALL') && conf.access.includes(oldAccess) && !conf.access.includes(newAccess));
    }

    const levelsToRemove = [3, 6, 7, 8, 9];
    if (!levelsToRemove.includes(oldAccess) || levelsToRemove.includes(newAccess)) {
      return [];
    }

    return conferences.filter((conf) => (conf.type === oldProject || conf.type === 'ALL') && conf.access.includes(oldAccess) && !conf.access.includes(newAccess));
  };

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    let error_text: null | string = null;
    if (!args || args.length < 1) {
      error_text = 'few_args';
    }

    const memberId = ctx.hasReplyMessage ? ctx.replyMessage?.senderId : await getMemberId(args[0] || '');
    if ((!memberId || memberId === -1) && error_text === null) {
      error_text = 'Не удалось найти пользователя';
    }

    const nickname = args[ctx.hasReplyMessage ? 0 : 1];
    if (!nickname && error_text === null) {
      error_text = 'Не указан никнейм';
    }

    const access = args[ctx.hasReplyMessage ? 1 : 2] ? parseInt(args[ctx.hasReplyMessage ? 1 : 2]) : undefined;
    if ((access === undefined || isNaN(access)) && error_text === null) {
      error_text = 'Не указан уровень доступа';
    }

    if (access !== undefined && access === 0 && error_text === null) {
      await ctx.send('🧠 | Для полного снятия доступа используйте команду /kicktech');
      return;
    }

    if (access !== undefined && !TechAdminLabels[access as TechAdmin] && error_text === null) {
      error_text = 'Неверный уровень доступа';
    }

    const serverId = args[ctx.hasReplyMessage ? 2 : 3] ? parseInt(args[ctx.hasReplyMessage ? 2 : 3]) : undefined;
    if (!serverId && error_text === null) {
      error_text = 'Не указан номер сервера';
    }

    if (error_text !== null) {
      const acecssList = Object.entries(TechAdminLabels).map(([key, label]) => `${emojiNumber(key)} — ${label}`);

      const tMessage: string[] = [
        `${ctx.userdata.sign}${ctx.userdata.cmdName} [ссылка/@ping] [Nick_Name] [ур. доступа] [сервер]`,
        '',
        '⚡ Уровни доступа:',
        ...acecssList
      ];

      if (error_text !== "few_args") {
        tMessage.push('', `⚠️ Ошибка: ${error_text}`);
      }

      await SendVK.usage(ctx, tMessage.join('\n'));
      return;
    }

    const validMemberId = memberId!;
    const validAccess = access! as TechAdmin;
    const validServerId = serverId!;

    const inviterTech = ctx.userdata.techUser!;
    const memberTech = await techadminsService.getTechAdminByVkID(validMemberId);

    if (!vk.isDeveloper(ctx.senderId)) {
      if (ctx.senderId === validMemberId) {
        await SendVK.danger(ctx, 'Вы не можете использовать эту команду на себе');
        return;
      }

      if (inviterTech.access <= 5 && inviterTech.server !== validServerId) {
        await SendVK.danger(ctx, 'Ваш уровень доступа не позволяет назначать тех. администраторов на другой сервер');
        return;
      }

      if (inviterTech.access <= 5 && validAccess > 1) {
        await SendVK.danger(ctx, 'Ваш уровень доступа не позволяет назначать уровни доступа выше 1');
        return;
      }

      if (inviterTech.access <= 8 && validAccess >= inviterTech.access) {
        await SendVK.danger(ctx, `Ваш уровень доступа не позволяет управлять этим тех. администратором`);
        return;
      }
    }

    const conferences = await techadminsService.getConferences(validAccess, validServerId <= 200 ? 'ARIZONA' : 'RODINA');

    if (memberTech) {
      let kickLogs: string[] = [];
      if (memberTech.access !== validAccess) {
        const conferences = await this.getConferencesToRemove(
          memberTech.access,
          validAccess,
          validServerId <= 200 ? 'ARIZONA' : 'RODINA',
          memberTech.server <= 200 ? 'ARIZONA' : 'RODINA'
        );

        kickLogs = await this.kickFromConferences(validMemberId, conferences);
      }

      const addsLogs = await this.addToConferences(validMemberId, conferences);
      await techadminsService.updateAdminByVkID(validMemberId, {
        server: validServerId,
        nickname,
        access: validAccess,
        post: TechAdminLabels[validAccess]
      });

      await ctx.send(
        [
          `🔄️ Пользователь ${await pingUser(memberTech.vkId, nickname ?? undefined)} успешно обновлен в техническом разделе:`,
          '',
          `👤 Никнейм: ${nickname}`,
          `🌐 Сервер: ${validServerId}`,
          `⚡ Доступ: ${validAccess} (${TechAdminLabels[validAccess] ?? 'Неизвестно'})`,
          '',
          '💬 Добавление в беседы:',
          ...addsLogs,
          '',
          '💬 Исключение из бесед:',
          ...kickLogs,
        ].join('\n')
      );
    } else {
      await techadminsService.createAdmin({
        vkId: validMemberId,
        nickname,
        server: validServerId,
        access: validAccess
      });

      const addsLogs = await this.addToConferences(validMemberId, conferences);

      await ctx.send(
        [
          `✅ Пользователь ${await pingUser(validMemberId, nickname ?? undefined)} успешно добавлен в технический раздел:`,
          '',
          `🏷️ Никнейм: ${nickname}`,
          `🏷️ Доступ: ${validAccess} (${TechAdminLabels[validAccess as TechAdmin] ?? 'Неизвестно'})`,
          `🌐 Сервер: ${validServerId}`,
          '',
          '💬 Добавление в беседы:',
          ...addsLogs
        ].join('\n')
      );
    }

    const alertMessage = `🔔 [Тех. Раздел] ${inviterTech.post ?? "Администратор"} (${inviterTech.access}) ${await pingUser(inviterTech.vkId, inviterTech.nickname ?? undefined)} [Сервер: ${inviterTech.server}] установил уровень доступа "${TechAdminLabels[validAccess as TechAdmin] ?? 'Неизвестно'}" (${validAccess}, был ${memberTech?.access ?? 0}) для пользователя ${await pingUser(validMemberId, nickname ?? undefined)} на сервере №${validServerId}`;

    await vk.client.api.messages.send({
      peer_id: VK_CHAT_TECH_ASSIST,
      random_id: getRandomId(),
      message: alertMessage,
      disable_mentions: true
    }).catch((e) => logger.warn(e));

    const staffMembers = await techadminsService.getTechAdminsByAccess(8);
    for (const member of staffMembers) {
      await vk.client.api.messages.send({
        peer_id: member.vkId,
        random_id: getRandomId(),
        message: alertMessage,
        disable_mentions: true
      }).catch((e) => logger.warn(e));
    }
  }
}

export default new MakeTechCommand();

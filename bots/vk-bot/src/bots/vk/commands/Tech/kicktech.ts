import { APIError, MessageContext, getRandomId } from 'vk-io';
import { VK_CHAT_TECH_ASSIST } from '~/envs';
import { TechAdmin, TechAdminLabels, TTechConference } from '~/types/tech.types';
import { gdrive } from '~/structures/GoogleAPI';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import techadminsService from '~/services/techadmins.service';
import pingUser from '~/helpers/pingUser';
import vk from '~/bots/vk';
import logger from '~/logger';
import wait from '~/helpers/wait';

class KickTechCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'kicktech', description: 'Снять технического администратора с должности' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 5,
        typeAccess: 'tech',
        aliases: ['kicktex'],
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

        await wait(1000);
      }
    }

    return text;
  }

  async kickFromSheets(memberEmail: string | null) {
    const text: string[] = [];

    if (!memberEmail) {
      text.push('- Нет привязанной почты');
    } else {
      const sheetsAdmins = await techadminsService.findSheets();
      const sheets = await gdrive.listSheetsWithAccessBySheetsIDs(sheetsAdmins.map((el) => el.sheetId));

      for (const sheet of sheets) {
        const name = sheet.name ?? "<Неизвестная таблица>";

        if (!sheet.id) {
          text.push(`🟥 ${name} | Не найдена (ID не существует)`);
          continue;
        }

        try {
          await gdrive.revokeAccess(sheet.id, memberEmail);
          text.push(`✅ ${name} (${sheet.id}) | Доступ отозван`);
        } catch (error: any) {
          text.push(`🟥 ${name} (${sheet.id}) | Не удалось отозвать доступ: ${error.message ?? "Неизвестная ошибка"}`);
          logger.warn(error);
        }
      }
    }

    return text;
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const memberId = ctx.hasReplyMessage ? ctx.replyMessage?.senderId : await getMemberId(args[0] || '');
    if (!memberId || memberId === -1) {
      await SendVK.usage(ctx, `${ctx.userdata.sign}${ctx.userdata.cmdName} [ссылка/@ping]`);
      return;
    }

    const kickerTech = ctx.userdata.techUser!;
    const memberTech = await techadminsService.getTechAdminByVkID(memberId);

    if (!memberTech) {
      await SendVK.danger(ctx, 'Пользователь не является тех. администратором');
      return;
    }

    if (!vk.isDeveloper(ctx.senderId)) {
      if (ctx.senderId === memberId) {
        await SendVK.danger(ctx, 'Вы не можете использовать эту команду на себе');
        return;
      }

      if (kickerTech.access <= 5 && kickerTech.server !== memberTech.server) {
        await SendVK.danger(ctx, 'Ваш уровень доступа не позволяет снимать тех. администраторов с другого сервера');
        return;
      }

      if (kickerTech.access <= 8 && memberTech.access >= kickerTech.access) {
        await SendVK.danger(ctx, `Ваш уровень доступа не позволяет управлять этим тех. администратором`);
        return;
      }
    }

    const conferences = await techadminsService.getConferences(0, memberTech.server <= 200 ? 'ARIZONA' : 'RODINA');
    const confsLogs = await this.kickFromConferences(memberId, conferences);
    const sheetsLogs = await this.kickFromSheets(memberTech.email);

    const newAccess = TechAdmin.NoRights;
    await techadminsService.updateAdminByVkID(memberId, {
      server: memberTech.server,
      nickname: memberTech.nickname,
      access: newAccess,
      post: TechAdminLabels[newAccess],
      email: null,
      discordId: null
    });

    await ctx.send(
      [
        `😵 Пользователь ${await pingUser(memberTech.vkId)} снят с должности технического администратора:`,
        '',
        `👤 Никнейм: ${memberTech.nickname}`,
        `🌐 Сервер: ${memberTech.server}`,
        `⚡ Доступ: ${memberTech.access} (${TechAdminLabels[memberTech.access as TechAdmin] ?? 'Неизвестно'})`,
        '',
        '💬 Исключение из бесед:',
        ...confsLogs,
        '',
        '📄 Исключение из таблиц:',
        ...sheetsLogs
      ].join('\n')
    );

    const alertMessage = `🔔 [Тех. Раздел] ${kickerTech.post ?? "Администратор"} (${kickerTech.access}) ${await pingUser(kickerTech.vkId, kickerTech.nickname ?? undefined)} [Сервер: ${kickerTech.server}] снял с должности "${TechAdminLabels[memberTech.access as TechAdmin] ?? 'Неизвестная должность'}" (${memberTech.access}) пользователя ${await pingUser(memberId, memberTech.nickname ?? undefined, "Gen")} на сервере №${memberTech.server}`;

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

export default new KickTechCommand();


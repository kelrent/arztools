import { APIError } from 'vk-io';
import { MessageContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import SendVK from '~/structures/SendVK';
import conferenceService from '~/services/conference.service';
import vk from '~/bots/vk';
import adminsService from '~/services/admins.service';
import getFullNameById from '~/helpers/getFullNameById';

class NewFormAdminButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'newformadm', description: 'Добавление в беседу' },
      beforeExecute: [],
      settings: {
        type: 'text',
        access: 4,
        typeAccess: 'admins',
        devOnly: false,
        category: 'Admins',
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const memberId = ctx.messagePayload['vkid'];
    const type = Number(ctx.messagePayload['type']);

    const bdid = +ctx.messagePayload['bdid'];

    if (!memberId || memberId === -1) {
      await SendVK.warn(ctx, 'Не найден ID пользователя в содержании кнопки!');
      return;
    }

    const adminForm = await adminsService.getFormById(bdid);
    if (!adminForm) {
      await SendVK.warn(ctx, `Не найдена форма с ID №${bdid}`);
      return;
    }

    if (type === 1) {
      if (adminForm.status !== 2) {
        const result = await adminsService.updateForm(bdid, { status: 2 });
        if (!result) {
          await SendVK.warn(ctx, `Не удалось изменить статус формы в БД c ID №${bdid}`);
          return;
        }
      }

      await ctx.send({
        message: `👀 Запущен процесс добавления пользователя [id${adminForm.vkid}|${(await getFullNameById(adminForm.vkid)).name}] в беседы будущих адм (~1 беседа в секунду)!`
      });

      const conferencesBAdm = await conferenceService.getConferenceRequired(adminForm.server, 'badm');
      const text = [];

      if (!conferencesBAdm.length) {
        text.push('- Не найдено бесед Будущих Администраторов!');
      }

      for (const conference of conferencesBAdm) {
        try {
          await vk.userBot.api.messages.addChatUser({
            chat_id: conference.uid,
            user_id: adminForm.vkid
          });
          text.push(`✅ Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Успешно добавлен!`);
        } catch (error: any) {
          if (error instanceof APIError) {
            if (error.message.includes('user already in')) {
              text.push(`✅ Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Уже есть в беседе!`);
              continue;
            }

            text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: ${error.message} [${error.code}]`);
          } else {
            text.push(`🛑 Беседа: "${conference.name}" [№${conference.uid} | ${conference.peer}] | Ошибка: ${error.message}`);
          }
        }
      }

      await ctx.send({
        message: `🐣 Завершено добавление пользователя [id${adminForm.vkid}|${(await getFullNameById(adminForm.vkid)).name}] в беседы будущих адм:\n\nСтатус:\n` + text.join('\n'),
        disable_mentions: true
      });
    } else if (type === 2) {
      if (adminForm.status === 3) {
        await ctx.send({
          message: `👋 Форма №${bdid} уже помечена как удалённая!`
        });
      } else {
        const result = await adminsService.updateForm(bdid, { status: 3 });
        if (!result) {
          await SendVK.warn(ctx, `Не удалось изменить статус формы в БД c ID №${bdid}`);
          return;
        }

        await ctx.send({
          message: `👋 Форма №${bdid} успешно помечена как удалённая!`
        });
      }
    }
  }
}

export default new NewFormAdminButton();

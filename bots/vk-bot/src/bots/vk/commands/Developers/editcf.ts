import { MessageContext, Keyboard } from 'vk-io';
import { editcfTypes, IConferences } from '~/types';
import BaseCommand from '~/structures/BaseCommand';
import conferenceService from '~/services/conference.service';
import SendVK from '~/structures/SendVK';
import serversService from '~/services/servers.service';
import { USER_BOT_ID } from '~/envs';
import pingUser from '~/helpers/pingUser';

class EditCfCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'editcf',
        description: 'Изменить настройки беседы'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: false,
        category: 'Developers',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 5,
        typeAccess: 'admins'
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const conference = await conferenceService.getConference(ctx.peerId - 2_000_000_000);
    if (!conference) {
      await SendVK.danger(ctx, `Беседа с №${ctx.peerId - 2_000_000_000} не зарегистрирована в Базе Данных`);
      return;
    }

    const server = await serversService.getServer(conference.server);

    if (!args.length) {
      const text: string[] = [];
      Object.entries(editcfTypes).forEach(([key, value], index) => {
        const isActive = conference[key as keyof IConferences];
        text.push(`${isActive ? '✅' : '❌'} [№${index + 1}] - ${value}`);
      });

      const keyboard = Keyboard.builder();

      keyboard
        .row()
        .textButton({
          label: 'Администрация',
          color: conference.admin ? Keyboard.POSITIVE_COLOR : Keyboard.SECONDARY_COLOR,
          payload: {
            command: 'editcf',
            type: 'admin',
            id: conference.id
          }
        })
        .textButton({
          label: 'Руководство',
          color: conference.chief ? Keyboard.POSITIVE_COLOR : Keyboard.SECONDARY_COLOR,
          payload: {
            command: 'editcf',
            type: 'chief',
            id: conference.id
          }
        });

      keyboard
        .row()
        .textButton({
          label: 'Техническая',
          color: conference.tech ? Keyboard.POSITIVE_COLOR : Keyboard.SECONDARY_COLOR,
          payload: {
            command: 'editcf',
            type: 'tech',
            id: conference.id
          }
        })
        .textButton({
          label: 'Отправка /tech',
          color: conference.zapros ? Keyboard.POSITIVE_COLOR : Keyboard.SECONDARY_COLOR,
          payload: {
            command: 'editcf',
            type: 'zapros',
            id: conference.id
          }
        });

      keyboard.row().textButton({
        label: 'Авто-кик при снятии',
        color: conference.kick ? Keyboard.POSITIVE_COLOR : Keyboard.SECONDARY_COLOR,
        payload: {
          command: 'editcf',
          type: 'kick',
          id: conference.id
        }
      });

      const userbot_cfid_info = conference.uid > 0 ? `✅ Бот ${await pingUser(USER_BOT_ID)} функционирует` : `⚠️ Бот ${await pingUser(USER_BOT_ID)} не работает (/addroot)`;

      const chatInfo = [
        `⭐ Название беседы: «${conference.name}» [ID: ${conference.peer}]`,
        `🔗 Подключена к серверу: ${server?.servername} (${conference.server})`,
        `🦾 Авто-доступ: ${conference.access > 0 ? conference.access : 'Отключено'} (/cfaccess)`,
        userbot_cfid_info,
        `🗑️ Отключить беседу: /cfunreg`,
        ``,
        `❔ Функции беседы: /editcf [1-${Object.keys(editcfTypes).length}] [1/0 (вкл/выкл)]`,
        text.join('\n'),
        ``,
        `👇 Быстрая настройка беседы 👇`
      ];

      await ctx.send({
        message: chatInfo.join('\n'),
        keyboard: keyboard.inline(true)
      });
    } else {
      if (isNaN(+args[0])) {
        await SendVK.danger(ctx, 'ID действия должен быть числом');
        return;
      }

      const type = +args[0];
      const value = +args[1];

      if (type < 1 || type > Object.keys(editcfTypes).length) {
        await SendVK.danger(ctx, `Используйте значение от 1 до ${Object.keys(editcfTypes).length}`);
        return;
      }

      if (value < 0 || value > 1) {
        await SendVK.danger(ctx, 'Используйте значение 1 или 0 (вкл/выкл)');
        return;
      }

      const key = Object.keys(editcfTypes)[type - 1] as keyof IConferences;
      const keyName = editcfTypes[key];
      const status = Boolean(value);
      await conferenceService.updateConferenceById(conference.id, {
        [key]: status
      });
      await SendVK.success(ctx, `Параметр "${keyName}" успешно ${status ? 'включен' : ' отключен'}`);
    }
  }
}

export default new EditCfCommand();

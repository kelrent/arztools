import { MessageContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import SendVK from '~/structures/SendVK';
import plural from '~/helpers/plural';
import toolsService from '~/services/tools.service';
import getFullNameById from '~/helpers/getFullNameById';
import { getRandomId } from 'vk-io';
import { gmail } from '~/structures/GoogleAPI';
import vk from '~/bots/vk';

class GiveAcceptButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'giveaccept', description: 'Выдать аццепт' },
      beforeExecute: [],
      settings: {
        type: 'text',
        devOnly: false,
        category: 'Admins',
        isOnlyUserCreateButton: false,
        cooldown: 5,
        disabled: false,
        access: 5,
        typeAccess: 'admins'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не найдены в системе Arizona Admins!');
      return;
    }

    if (ctx.userdata.adminUser.access < (ctx.messagePayload['server'] >= 500 ? 5 : 6)) {
      await SendVK.danger(ctx, 'Выполнять поиск кода аццепта может только руководство сервера!');
      return;
    }

    if (ctx.messagePayload['type'] === 'no') {
      if (ctx.messagePayload['game']) {
        const lastAccept = await toolsService.getLastAccept(ctx.messagePayload['nickname'], ctx.messagePayload['server']);
        if (!lastAccept) {
          await SendVK.danger(ctx, `Пользователь @id${ctx.messagePayload['vk']}(${ctx.messagePayload['nickname']}) не запрашивал аццепт! Если это не так, сообщите разработчику`);
          return;
        }

        const verifier = await getFullNameById(lastAccept.verifier);

        if (lastAccept.status === 0) {
          await toolsService.updateAcceptStatus(lastAccept.id, 2, ctx.senderId, null);
          await ctx.send(`👀 Выдача аццепта отклонена для @id${ctx.messagePayload['vk']}(${ctx.messagePayload['nickname']})`);
          return;
        } else if (lastAccept.status === 1) {
          await SendVK.danger(
            ctx,
            `Аццепт пользователю @id${ctx.messagePayload['vk']}(${ctx.messagePayload['nickname']}) уже был выдан администратором ${verifier ? `${verifier.name}` : `Неизвестно (${lastAccept.verifier})`}`
          );
          return;
        } else if (lastAccept.status === 2) {
          await SendVK.danger(
            ctx,
            `Аццепт пользователю @id${ctx.messagePayload['vk']}(${ctx.messagePayload['nickname']}) уже был отказан администратором ${verifier ? `${verifier.name}` : `Неизвестно (${lastAccept.verifier})`}`
          );
          return;
        } else if (lastAccept.status === 3) {
          await SendVK.danger(ctx, `Ошибка выполнения операции. Эта форма является ошибочной`);
          return;
        } else {
          await SendVK.danger(ctx, `Ошибка выполнения операции. Неизвестный статус`);
          return;
        }
      } else {
        await ctx.send(`❤️ Выдача аццепта администратору @id${ctx.messagePayload['vk']}(${ctx.messagePayload['nickname']}) отказана!`);
        return;
      }
    }

    if (ctx.messagePayload['type'] === 'yes') {
      const processMessage = await ctx.send(`⏳ Поиск кода аццепта для администратора ${ctx.messagePayload['nickname']}. Это может занять некоторое время, пожалуйста, подождите..`);

      if (!gmail) {
        await processMessage.editMessage({ message: '⚠️ Сервис почты недоступен, сообщите разработчику!' });
        return;
      }

      let mails;
      try {
        mails = await gmail.getIncomingMails(30);
      } catch {
        await processMessage.editMessage({ message: '⚠️ Не удалось получить письма с Gmail!' });
        return;
      }

      const info: { code: string | null; sendTime: null | number } = {
        code: null,
        sendTime: null
      };

      const mail_senders = ['noreply@arizona-rp.com', 'webmaster@union-u.net'];

      for (const mail of mails) {
        const fromEmail = mail.from.match(/<(.+?)>/)?.[1] || mail.from;
        const from = fromEmail.toLowerCase();
        if (!mail_senders.includes(from)) {
          continue;
        }

        let regex: RegExp;
        let code: string | undefined;
        let foundNickname: string | undefined;

        if (from === 'noreply@arizona-rp.com') {
          regex = /Администратор (\S+) отправил запрос на подтверждение прав администратора/;
          const match = mail.body?.match(regex);
          if (match) {
            foundNickname = match[1];
            code = mail.body?.match(/\r\n\s*(\d+)\r\n/)?.[1];
          }
        } else if (from === 'webmaster@union-u.net') {
          regex = /Код для подтверждения администратора (\S+): (\d+)/;
          const match = mail.body?.match(regex);
          if (match) {
            foundNickname = match[1];
            code = match[2];
          }
        }

        if (code && foundNickname && foundNickname === ctx.messagePayload['nickname']) {
          const mailDate = new Date(mail.date).getTime() / 1000;
          const currentTime = Date.now() / 1000;
          info['code'] = code;
          info['sendTime'] = currentTime - mailDate;
          break;
        }
      }

      if (!info['code'] && !info['sendTime']) {
        await processMessage.editMessage({
          message: `🙅‍♂️ @id${ctx.messagePayload['vk']}(${ctx.messagePayload['nickname']}) не запрашивал код за последние 30 минут`
        });
        return;
      }

      if (ctx.messagePayload['game']) {
        const lastAccept = await toolsService.getLastAccept(ctx.messagePayload['nickname'], ctx.messagePayload['server']);
        if (!lastAccept) {
          await processMessage.editMessage({
            message: `🤷‍♂️ Не найдено запроса аццепта администратора @id${ctx.messagePayload['vk']}(${ctx.messagePayload['nickname']}) в Базе данных`
          });
          return;
        }

        const verifier = await getFullNameById(lastAccept.verifier);

        if (lastAccept.status === 0) {
          await toolsService.updateAcceptStatus(lastAccept.id, 1, ctx.senderId, info.code);
          await processMessage.editMessage({
            message: `✅ Аццепт успешно выдан администратору @id${ctx.messagePayload['vk']}(${ctx.messagePayload['nickname']}) (его код: ${info.code})`
          });

          const toolsUser = await toolsService.getUser(ctx.messagePayload['nickname'], ctx.messagePayload['server']);
          if (toolsUser) {
            await toolsService.updateVSerial(toolsUser.id, toolsUser.l_serial);
          }

          return;
        } else if (lastAccept.status === 1) {
          await processMessage.editMessage({
            message: `✅ Аццепт пользователю @id${ctx.messagePayload['vk']}(${ctx.messagePayload['nickname']}) уже был выдан администратором ${verifier ? `${verifier.name}` : `Неизвестно (${lastAccept.verifier})`}`
          });
          return;
        } else if (lastAccept.status === 2) {
          await processMessage.editMessage({
            message: `🛑 Аццепт пользователю @id${ctx.messagePayload['vk']}(${ctx.messagePayload['nickname']}) уже был отказан администратором ${verifier ? `${verifier.name}` : `Неизвестно (${lastAccept.verifier})`}`
          });
          return;
        } else if (lastAccept.status === 3) {
          await processMessage.editMessage({
            message: `⚠️ Ошибка выполнения операции. Эта форма является ошибочной`
          });
          return;
        } else {
          await processMessage.editMessage({
            message: `⚠️ Ошибка выполнения операции. Неизвестный статус`
          });
          return;
        }
      } else {
        const time = `(был получен ${Number(info.sendTime) < 60 ? 'только что' : `${plural(Number(info.sendTime), 'минуту назад', 'минуты назад', 'минут назад')}`}`;
        await vk.client.api.messages.send({
          peer_id: ctx.messagePayload['peer'] + 2_000_000_000,
          random_id: getRandomId(),
          message: `🟢 Подтверждение администратора @id${ctx.messagePayload['vk']}(${ctx.messagePayload['nickname']})\n🖥️ Ваш код: ${info.code} ${time}\n\n‼️ Данный код действителен до перезахода`
        });

        await processMessage.editMessage({
          message: `🟢 Код успешно получен (${info.code}) и отправлен администратору @id${ctx.messagePayload['vk']}(${ctx.messagePayload['nickname']}) в беседу, из которой он был запрошен`
        });
      }
    }
  }
}

export default new GiveAcceptButton();

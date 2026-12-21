import { MessageContext } from 'vk-io';
import { gmail } from '~/structures/GoogleAPI';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';

class FindCodeCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'findcode',
        description: 'Найти код подтверждения с почты'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 6,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    if (ctx.userdata.adminUser.lvl <= 0) {
      await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      return;
    }

    const minutes = args.length > 0 ? parseInt(args[0]) : 30;
    const nickname = args.length > 1 ? args.slice(1).join(' ').trim() : null;

    let processMessage = await ctx.send(
      nickname ? `⏳ Поиск кода аццепта для администратора ${nickname} за последние ${minutes} м., подождите...` : `⏳ Поиск всех кодов аццепта за последние ${minutes} м., подождите...`
    );

    if (!gmail) {
      await processMessage.editMessage({ message: '⚠️ Сервис почты недоступен, сообщите разработчику!' });
      return;
    }

    let mails;
    try {
      mails = await gmail.getIncomingMails(minutes);
    } catch {
      await processMessage.editMessage({ message: '⚠️ Не удалось получить письма с Gmail!' });
      return;
    }

    const mail_senders = ['noreply@arizona-rp.com', 'webmaster@union-u.net'];
    const allCodes: { nickname: string; code: string; sendTime: number }[] = [];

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

      if (code && foundNickname) {
        const mailDate = new Date(mail.date).getTime() / 1000;
        const currentTime = Date.now() / 1000;
        allCodes.push({
          nickname: foundNickname,
          code,
          sendTime: Math.max(0, currentTime - mailDate)
        });
      }
    }

    if (nickname) {
      const userCode = allCodes.find((c) => c.nickname === nickname);
      if (!userCode) {
        await processMessage.editMessage({ message: `🙅‍♂️ ${nickname} не запрашивал код за последние ${minutes} м.` });
        return;
      }

      await processMessage.editMessage({
        message: `🟢 Код успешно получен (${userCode.code}) для администратора ${nickname}.`
      });
    } else {
      if (allCodes.length === 0) {
        await processMessage.editMessage({ message: `🙅‍♂️ За последние ${minutes} м. не было запросов кодов` });
        return;
      }

      let message = `📧 Полученные коды за последние ${minutes} м.:\n`;
      const seen = new Set();
      let i = 0;

      for (const c of allCodes) {
        if (seen.has(c.nickname)) {
          continue;
        }

        seen.add(c.nickname);
        i++;

        const timeAgo = Math.round(c.sendTime / 60);
        message += `${i}) ${c.nickname} - ${c.code} (${timeAgo} м. назад)\n`;
      };

      await processMessage.editMessage({ message: message.trim() });
    }
  }
}

export default new FindCodeCommand();

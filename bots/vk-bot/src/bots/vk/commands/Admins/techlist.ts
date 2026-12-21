import { MessageContext } from 'vk-io';
import { Keyboard } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import conferenceService from '~/services/conference.service';
import techQuestionService from '~/services/techQuestion.service';
import getFullNameById from '~/helpers/getFullNameById';
import adminsService from '~/services/admins.service';
import chunk from '~/helpers/chunk';
import { parseNicknamesArray } from '~/helpers/safeJsonParse';
import { dateToHuman } from '~/helpers/dateFormatHelper';

class TechListCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'techlist', description: 'Список открытых обращений в тех.разделе' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  matchNicknames(text: string) {
    const regex = /([A-z0-9]+_[A-z0-9]+)/g;
    const matches = [...text.matchAll(regex)];
    if (matches.length > 0) {
      let mass = '';
      matches.forEach((match) => {
        mass += `- ${match[1]}\n`;
      });
      return `👤 Найденные никнеймы в сообщении:\n${mass}`;
    } else {
      return '⛔ Никнеймы в сообщении не найдены!';
    }
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const conference = await conferenceService.getConference(ctx.peerId - 2_000_000_000);
    if (!conference) {
      await SendVK.warn(ctx, 'Беседа не зарегистрирована в Arizona Admins');
      return;
    }

    if (!conference.tech) {
      await SendVK.warn(ctx, 'Список открытых обращений доступен в конференции технической администрации!');
      return;
    }

    const techq = await techQuestionService.getHasNotClosed(conference.server);
    if (!techq.length) {
      await SendVK.warn(ctx, 'Не найдено открытых обращений!');
      return;
    }

    for (const tech of techq) {
      const jsonNicks = parseNicknamesArray(tech.nickname);
      const nicknames = !tech.isGame
        ? this.matchNicknames(tech.text)
        : jsonNicks.length === 0
          ? '⛔ Никнеймы в сообщении не найдены!'
          : `👤 Найденные никнеймы в сообщении:\n${jsonNicks.map((nick) => `- ${nick}`).join('\n')}`;
      const button = Keyboard.builder()
        .textButton({
          label: '📦 Закрыть без ответа',
          payload: {
            command: 'closetech',
            id: tech.id
          },
          color: Keyboard.NEGATIVE_COLOR
        })
        .inline(true);

      let userNick = '';
      if (!isNaN(+tech.quested)) {
        userNick = `@id${tech.quested} (${(await getFullNameById(+tech.quested)).name})`;
      } else {
        const find = await adminsService.getAdminByNickAndServer(`${tech.quested}`, tech.server);
        if (find) {
          userNick = `@id${find.vkid} (${tech.quested})`;
        } else {
          userNick = tech.quested;
        }
      }

      const text = `⚙ Открытое обращение №${tech.id} ⚙\n\n🙎‍♂ Отправитель: ${userNick}\n💻 Отправлено с помощью Arizona Tools\n⏳ Время отправки: ${dateToHuman(new Date(tech.createdAt))}\n\n✉ Сообщение: ${tech.text}\n\n${nicknames}\n\n🗣 Для ответа используйте свайп ("Ответить") или команду /sendtech ${tech.id} [ответ]`;
      const chunks = chunk(text, 2500);
      let i = 0;
      for (const _chunk of chunks) {
        if (i === 0) {
          await ctx.send({
            message: _chunk,
            keyboard: button
          });
        } else {
          await ctx.send({
            message: _chunk
          });
        }

        i++;
      }
    }
  }
}

export default new TechListCommand();

import { getRandomId, Keyboard } from 'vk-io';
import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import conferenceService from '~/services/conference.service';
import techQuestionService from '~/services/techQuestion.service';
import { dateToHuman } from '~/helpers/dateFormatHelper';

class TechCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'tech', description: 'Отправить запрос в тех.раздел' },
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

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const conference = await conferenceService.getConference(ctx.peerId - 2_000_000_000);
    if (!conference) {
      await SendVK.warn(ctx, 'Беседа не зарегистрирована в Arizona Admins');
      return;
    }

    if (!conference.zapros && !conference.zaproswo) {
      await SendVK.warn(ctx, 'Отправка запросов технической администрации доступна в конференции для запросов!');
      return;
    }

    const reasons = args.slice(0).join(' ').trim();
    if (!reasons) {
      await SendVK.danger(ctx, 'Необходимо указать причину обращения');
      return;
    }

    const parseNickname = new RegExp(/([A-z0-9]+_[A-z0-9]+)/gi);
    const testNickname = reasons.match(parseNickname) || [];
    let mass = '';
    if (testNickname.length !== 0) {
      testNickname.forEach((nickname) => {
        mass += `- ${nickname}\n`;
      });
    }

    const nickList = testNickname.length === 0 ? '⛔ Никнеймы в обращении не найдены!' : `👤 Найденные никнеймы в сообщении:\n${mass}`;

    const tech = await techQuestionService.create({
      text: reasons,
      server: conference.server,
      quested: `${ctx.senderId}`,
      nickname: testNickname.length === 0 ? JSON.stringify('[]') : JSON.stringify(testNickname)
    });

    if (!tech) {
      await SendVK.danger(ctx, 'Ошибка при создании запроса!');
      return;
    }

    const count = await techQuestionService.getCount(conference.server);

    const conferencesTech = await conferenceService.getConferenceOnlyTech(conference.server);
    if (!conferencesTech.length) {
      await ctx.reply('💙 Для Вашего сервера не найдено бесед технической администрации!');
      return;
    }

    for (const conferenceTech of conferencesTech) {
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

      await vk.client.api.messages.send({
        message: [
          `📨 Новое обращение №${tech.id}:`,
          '',
          `🙎‍♂ Отправитель: ${ctx.userdata.vkName}`,
          '💻 Отправлено через @arztools (VK Бота)',
          `⏳ Время отправки: ${dateToHuman(new Date())}`,
          '',
          `✉ Сообщение:`,
          reasons,
          '',
          `${nickList}`,
          '',
          `💡 Для ответа используйте свайп ("Ответить") или команду /sendtech ${tech.id} [ответ]`
        ].join('\n'),
        random_id: getRandomId(),
        peer_id: conferenceTech.peer + 2_000_000_000,
        keyboard: button
      });
    }

    await ctx.reply(`🚀 Ваше обращение технической администрации успешно отправлено!\n\n✉ Номер обращения: ${tech.id}\n👀 Позиция в очереди: ${count}`);
  }
}

export default new TechCommand();

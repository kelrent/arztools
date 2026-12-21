import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import RepilotAPI from '~/structures/RepilotAPI';
import SendVK from '~/structures/SendVK';
import getDaysDiffUnix from '~/helpers/getDaysDiffUnix';
import plural from '~/helpers/plural';

class RCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'r', description: 'Получить ответ на похожий вопрос в репорт' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: false,
        category: 'Main',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 10,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const project = args[0];
    const question = args.slice(1).join(' ').trim();
    if (!['a', 'r'].includes(project) || question.length < 5) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [a/r] [вопрос (не менее 5 символов)]\n\na = Arizona RP\nr = Rodina RP`);
      return;
    }

    const response = await RepilotAPI.findSimilarReport(project === 'a' ? 'arizona' : 'rodina', question);

    if (response.success) {
      const age = getDaysDiffUnix(response.date);
      const answerAge = age <= 0 ? 'сегодня' : plural(age, 'день', 'дня', 'дней', true) + ' назад';
      ctx.reply([`📩 Похожий вопрос (сходство ${Math.floor(response.score)}%):`, `- ${response.question}`, '', `❔ Ответ администратора (дан ${answerAge}):`, `- ${response.answer}`].join('\n'));
    } else {
      ctx.reply('🤷‍♂️ Не удалось найти похожего вопроса');
    }
  }
}

export default new RCommand();

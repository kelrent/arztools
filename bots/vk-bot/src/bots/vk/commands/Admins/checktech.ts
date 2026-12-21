import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import conferenceService from '~/services/conference.service';
import serversService from '~/services/servers.service';
import techQuestionService from '~/services/techQuestion.service';
import pingUser from '~/helpers/pingUser';

class CheckTechCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'checktech', description: 'Статистика закрытых обращений тех. раздела' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 4,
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
    const conference = await conferenceService.getConference(ctx.peerId - 2_000_000_000);
    if (!conference) {
      await SendVK.warn(ctx, 'Беседа не зарегистрирована в Arizona Admins');
      return;
    }

    if (!conference.tech) {
      await SendVK.warn(ctx, 'Просматривать статистику закрытых обращений можно только в беседе своего сервера!');
      return;
    }

    if (args.length < 1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [server] (неделя/месяц)`);
      return;
    }

    const serverId = args[0];
    if (!serverId || isNaN(+serverId) || !Number.isInteger(+serverId)) {
      await SendVK.danger(ctx, 'Не указан ID сервера или он не является числом');
      return;
    }

    const range = args[1] ? args[1].toLowerCase() : 'неделя';
    if (!['неделя', 'месяц'].includes(range)) {
      await SendVK.danger(ctx, 'Допустимые значения: неделя, месяц');
      return;
    }

    const period = range === 'неделя' ? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const name = range === 'неделя' ? 'за неделю' : 'за месяц';

    const serverInfo = await serversService.getServer(+serverId);
    if (!serverInfo) {
      await SendVK.warn(ctx, 'Указанный сервер не подключён к системе тех.раздела');
      return;
    }

    const conferencesTech = await conferenceService.getConferenceOnlyTech(+serverId);
    if (!conferencesTech.length) {
      await SendVK.warn(ctx, 'Указанный сервер не подключён к системе тех.раздела');
      return;
    }

    if (+serverId !== conference.server && Number(ctx.userdata.adminUser?.access) < 6) {
      await SendVK.warn(ctx, 'Просматривать статистику закрытых обращений можно только в беседе своего сервера!');
      return;
    }

    const techReports = await techQuestionService.getGroupedCountClosedTech(+serverId, period);

    let text = `⏰ Статистика закрытых обращений в тех.раздел сервера ${serverInfo.servername} ${name}\n\n`;
    let i = 0;
    for (const report of techReports) {
      i++;
      const ping = report.closedId ? await pingUser(report.closedId) : "Неизвестный";
      text += `${i}) ${ping} ${report._count.closedId} обращений\n`;
    }

    const [total, opened, closed] = await Promise.all([
      techQuestionService.getTotalCount(+serverId, 'all'),
      techQuestionService.getTotalCount(+serverId, 'open'),
      techQuestionService.getTotalCount(+serverId, 'closed')
    ]);

    text += `\n📕 Открыто обращений: ${opened}\n📗 Закрыто обращений: ${closed}\n📚 Всего обращений: ${total}`;

    await ctx.send(text, { disable_mentions: true });
  }
}

export default new CheckTechCommand();

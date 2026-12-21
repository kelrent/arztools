import { MessageContext } from 'vk-io';
import { getRandomId } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import conferenceService from '~/services/conference.service';
import techQuestionService from '~/services/techQuestion.service';
import getFullNameById from '~/helpers/getFullNameById';
import getFormatedTimeDiff from '~/helpers/getFormatedTimeDiff';
import vk from '~/bots/vk';
import adminsService from '~/services/admins.service';

class SendTechCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'sendtech', description: 'Ответить на запрос в тех.разделе' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 4,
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

    if (args?.length < 2) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ID обращения] [Ответ]`);
      return;
    }

    const id = Number(args[0]);
    if (!Number.isInteger(id)) {
      await SendVK.danger(ctx, 'ID обращения указан неверно!');
      return;
    }

    const answer = args.slice(1).join(' ').trim();
    if (!answer) {
      await SendVK.danger(ctx, 'Необходимо указать ответ на обращение');
      return;
    }

    const techReport = await techQuestionService.getTechById(id);
    if (!techReport) {
      await SendVK.danger(ctx, `Обращения №${id} не существует`);
      return;
    } else if (techReport.server !== conference.server) {
      await SendVK.danger(ctx, `Обращение №${id} не принадлежит Вашему серверу!`);
      return;
    } else if (techReport.isClosed) {
      await SendVK.warn(
        ctx,
        `Обращение №${id} уже закрыто пользователем ${techReport.closedId !== null ? `${(await getFullNameById(techReport.closedId)).name}` : `неизвестно (${techReport.closedId})`}!`
      );
      return;
    }

    await techQuestionService.updateTechById(id, {
      isClosed: true,
      closedId: ctx.senderId,
      closedText: String(answer)
    });

    let userNick = '';
    if (!isNaN(+techReport.quested)) {
      userNick = `@id${techReport.quested} (${(await getFullNameById(+techReport.quested)).name})`;
    } else {
      const find = await adminsService.getAdminByNickAndServer(`${techReport.nickname}`, techReport.server);
      if (find) {
        userNick = `@id${find.vkid} (${techReport.quested})`;
      } else {
        userNick = techReport.quested;
      }
    }

    const timeDiff = getFormatedTimeDiff(new Date(new Date(techReport.createdAt).getTime() - 10800000));
    const result_answer = [
      `🔐 Ответ по обращению №${techReport.id}`,
      '',
      `📩 Сообщение от ${userNick}:`,
      techReport.text,
      '',
      `➡️ Ответ от @id${ctx.senderId} (${ctx.userdata.adminUser?.nick}):`,
      answer,
      '',
      `⚡ Закрыто за ${timeDiff}`
    ].join('\n');

    const techConfs = await conferenceService.getTechConferences(techReport.server);
    for (const cf of techConfs) {
      await vk.client.api.messages.send({
        message: result_answer,
        peer_id: cf.peer + 2_000_000_000,
        random_id: getRandomId()
      });
    }

    ctx.reply(`⚡ Обращение №${techReport.id} успешно закрыто за ${timeDiff}`);
  }
}

export default new SendTechCommand();

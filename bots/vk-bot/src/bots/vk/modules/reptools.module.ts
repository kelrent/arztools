import { MessageCreateEventVK } from '../events';
import { MessageContext } from 'vk-io';
import { MAIN_GROUP_ID } from '~/envs';
import { getServerInfo } from '~/constants';
import BaseModule from '~/structures/BaseModule';
import vk from '~/bots/vk';
import SendVK from '~/structures/SendVK';
import toolsService from '~/services/tools.service';

class ReptoolsModule extends BaseModule {
  constructor() {
    super({
      data: {
        name: "ReptoolsModule",
        description: "Ответы на обращения в /reptools"
      }
    });
  }

  async reptoolsAnswer(context: MessageContext) {
    if (vk.isDeveloper(context.senderId)) {
      if (context.hasReplyMessage && context.replyMessage) {
        if (context.replyMessage.text) {
          if (context.replyMessage.senderId === MAIN_GROUP_ID) {
            const msgText = context.replyMessage.text;
            if (msgText.includes('#bug') || msgText.includes('#improvement')) {
              const getId = msgText.match(/ID: (\d+)/);
              if (!getId) {
                return await SendVK.warn(context, 'Не удалось получить ID обращения пользователя');
              }

              const idReport = getId[1];
              const appeals = await toolsService.getAppealsById(+idReport);
              if (!appeals) {
                return await SendVK.warn(context, `Не удалось найти обращение №${idReport} в Базе Данных`);
              }

              const isEmpty = Object.keys(JSON.parse(`${appeals.info}`)).length === 0;
              if (isEmpty) {
                return await SendVK.warn(context, `Обращение №${idReport} не содержит информации`);
              }

              const techReport = JSON.parse(`${appeals.info}`);
              if (appeals.received == 1) {
                return await SendVK.warn(context, `На обращение ${techReport.info} уже дан ответ!\n\nОтвет: ${appeals.answer}`);
              }

              await toolsService.updateAppealAnswer(+idReport, `${context.text}`);
              const serverName = await getServerInfo(appeals.server!).then((r) => r?.name ?? 'Неизвестный');
              return await SendVK.success(
                context,
                `Ответ на ${appeals.type == 1 ? 'баг/недоработку' : 'предложение'} отправлен пользователю ${techReport.nick} [${techReport.lvl} LVL | AUTH: ${appeals.user_id}] с сервера ${serverName}`
              );
            }
          }
        }
      }
    }
  }

  override async cmd() {
    MessageCreateEventVK.addCallback(this.reptoolsAnswer);
  }
}

export default new ReptoolsModule();

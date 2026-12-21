import { MessageContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import conferenceService from '~/services/conference.service';
import SendVK from '~/structures/SendVK';
import techQuestionService from '~/services/techQuestion.service';
import getFullNameById from '~/helpers/getFullNameById';
import getFormatedTimeDiff from '~/helpers/getFormatedTimeDiff';

class CloseTechButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'closetech', description: 'Закрыть обращение' },
      beforeExecute: [],
      settings: {
        type: 'text',
        devOnly: false,
        category: 'Admins',
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const conference = await conferenceService.getConference(ctx.peerId - 2_000_000_000);
    const id: number = ctx.messagePayload['id'];
    if (!conference) {
      await SendVK.warn(ctx, 'Беседа не зарегистрирована в Arizona Admins');
      return;
    }

    if (!conference.tech) {
      await SendVK.warn(ctx, 'Закрывать обращения можно только в беседе технической администрации!');
      return;
    }

    const techReport = await techQuestionService.getTechById(id);
    if (!techReport) {
      await SendVK.warn(ctx, `Не найдено обращение №${id} в технический раздел`);
      return;
    }

    if (techReport.server !== conference.server) {
      await SendVK.warn(ctx, `Обращение №${id} не принадлежит Вашему серверу!`);
      return;
    }

    if (techReport.isClosed) {
      await SendVK.warn(
        ctx,
        `Обращение №${id} уже закрыто пользователем ${techReport.closedId !== null ? `${(await getFullNameById(techReport.closedId)).name}` : `неизвестно (${techReport.closedId})`}!`
      );
      return;
    }

    await techQuestionService.updateTechById(id, {
      isClosed: true,
      closedId: ctx.senderId,
      closedText: null,
      isChecked: true
    });

    const timeDiff = getFormatedTimeDiff(new Date(new Date(techReport.createdAt).getTime() - 10800000));
    await ctx.send(`⚡ Обращение №${id} успешно закрыто за ${timeDiff} без ответа!`);
    return;
  }
}

export default new CloseTechButton();

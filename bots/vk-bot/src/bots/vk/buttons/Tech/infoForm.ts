import BaseButton from '~/structures/BaseButton';
import vk from '~/bots/vk';
import techadminsService from '~/services/techadmins.service';
import { PlayerInfoBuilder } from '~/bots/vk/shared/playerInfo';
import { MessageEventContext } from 'vk-io';

class InfoFormButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'infoForm', description: 'Одобрение формы /info' },
      beforeExecute: [],
      settings: {
        type: 'callback',
        devOnly: false,
        category: 'Tech',
        cooldown: 5,
        disabled: false,
        access: 1,
        typeAccess: 'tech',
        logsCommand: true
      }
    });
  }

  protected async cmd(ctx: MessageEventContext): Promise<void> {
    const server: number = Number(ctx.eventPayload?.server);
    const player: string = String(ctx.eventPayload?.nickname);
    const executor: number = Number(ctx.eventPayload?.executor);

    const techAccepter = ctx.userdata.techUser!;
    if (techAccepter.server !== server && techAccepter.access < 5) {
      await vk.snackbar(ctx, '❌ У вас недостаточно прав для одобрения данной формы!');
      return;
    }

    const techExecutor = await techadminsService.getTechAdminByVkID(executor);
    if (!techExecutor) {
      await vk.snackbar(ctx, '❌ Автор формы уже не является тех. администратором!');
      await vk.client.api.messages.delete({
        peer_id: ctx.peerId,
        cmids: ctx.conversationMessageId!,
        delete_for_all: true
      }).catch(() => { });
      return;
    }

    await vk.client.api.messages.edit({
      peer_id: ctx.peerId,
      conversation_message_id: ctx.conversationMessageId!,
      message: `🔎 Поиск информации о пользователе ${player} (сервер: №${server})`
    });

    const builder = new PlayerInfoBuilder();
    const result = await builder.build({
      player,
      server,
      showExecutorInfo: true,
      executorId: executor,
      accepterId: ctx.userId
    });

    if (!result.success) {
      await vk.client.api.messages.edit({
        peer_id: ctx.peerId,
        conversation_message_id: ctx.conversationMessageId!,
        message: result.error
      });
      return;
    }

    await vk.client.api.messages.edit({
      peer_id: ctx.peerId,
      conversation_message_id: ctx.conversationMessageId!,
      ...result.data
    });
  }
}

export default new InfoFormButton();

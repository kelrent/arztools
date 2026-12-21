import { KeyboardBuilder, MessageEventContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import plural from '~/helpers/plural';
import { getServerInfo } from '~/constants';
import { PlayerOnlineBuilder } from '~/bots/vk/shared/playerOnline';
import vk from '~/bots/vk';

class GetOnlineButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'getOnline', description: 'Онлайн пользователя' },
      beforeExecute: [],
      settings: {
        type: 'callback',
        devOnly: false,
        category: 'Admins',
        cooldown: 5,
        disabled: false,
        access: 1,
        typeAccess: 'admins',
        logsCommand: true,
        specialAccess: { tech: 1 }
      }
    });
  }

  private getCurrentMonday() {
    const date = new Date(Date.now() + 3 * 60 * 60 * 1000);
    const day = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() - day + 1);
    date.setUTCHours(0, 0, 0, 0);

    return date;
  }

  private getCurrentSunday() {
    const date = this.getCurrentMonday();
    date.setUTCDate(date.getUTCDate() + 6);
    date.setUTCHours(23, 59, 59, 999);

    return date;
  }

  protected async cmd(ctx: MessageEventContext): Promise<void> {
    const player = ctx.eventPayload?.player;
    const server = Number(ctx.eventPayload?.server);
    const days = ctx.eventPayload?.days === "week" ? 0 : Number(ctx.eventPayload?.days);

    if (!player || isNaN(server) || isNaN(days)) {
      await vk.snackbar(ctx, '❌ Ошибка валидации данных');
      return;
    }

    const serverInfo = await getServerInfo(server);
    if (!serverInfo) {
      await vk.snackbar(ctx, `❌ Неизвестный номер сервера (${server})`);
      return;
    }

    if (days > 180) {
      await vk.snackbar(ctx, `❌ Вы не можете просматривать онлайн более чем за 180 дней`);
      return;
    }

    const strDays = days === 0 ? 'текущую неделю' : plural(days, 'день', 'дня', 'дней', true);
    const serverTag = server.toString().padStart(2, '0');

    let minDate: Date;
    let maxDate: Date;
    if (days === 0) {
      minDate = this.getCurrentMonday();
      maxDate = this.getCurrentSunday();
    } else {
      maxDate = new Date();
      maxDate.setUTCHours(23, 59, 59, 999);

      minDate = new Date(maxDate.getTime() - (days - 1) * 86400 * 1000);
      minDate.setUTCHours(0, 0, 0, 0);
    }

    const abortKey = `${ctx.userId}_online_btn`;

    const message = await ctx.send({
      message: `🔎 Получение онлайна игрока [${serverTag}]${player} за ${strDays}..`,
      keyboard: new KeyboardBuilder().inline().callbackButton({
        label: 'Отменить операцию',
        color: 'negative',
        payload: {
          command: 'abort',
          key: abortKey
        }
      })
    });

    const builder = new PlayerOnlineBuilder();
    const result = await builder.build({
      nickname: player,
      server: server,
      firstDate: minDate,
      lastDate: maxDate,
      abortKey: abortKey
    });

    if (!result.success) {
      await message.editMessage({ message: result.error });
      return;
    }

    await message.editMessage(result.data);
  }
}

export default new GetOnlineButton();

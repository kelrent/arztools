import logger from '~/logger';
import { getServerInfo } from '~/constants';
import Shinoa from '~/structures/Shinoa';
import nws from '~/helpers/numberWithSpaces';
import { IShinoaAPIPlayerBusiness, IShinoaAPIPlayerCar, IShinoaAPIPlayerHouse, IShinoaAPIPlayerTrailer } from '~/types';
import buildMessageAsHTML from '~/helpers/buildMessageAsHTML';

export interface PlayerPropertyOptions {
  player: string;
  server: number;
}

interface PlayerPropertyResultSuccess {
  success: true;
  data: {
    message: string;
  };
}

interface PlayerPropertyResultError {
  success: false;
  error: string;
}

export type PlayerPropertyResult = PlayerPropertyResultSuccess | PlayerPropertyResultError;

export class PlayerPropertyBuilder {
  private formatCarInfo(car: IShinoaAPIPlayerCar, server: number): string {
    return `${car.name} [<a href="https://logs.shinoa.tech/tech/cars?name=${car.id}&server=${server}">${car.id}</a>]`;
  }

  private formatHouseInfo(house: IShinoaAPIPlayerHouse): string {
    return `№${house.id} | В шкафу: $${nws(house.money)}`;
  }

  private formatBusinessInfo(business: IShinoaAPIPlayerBusiness): string {
    return `№${business.id} | ${business.name} | Баланс: $${nws(business.money)}, ${nws(business.btc)} BTC, ${nws(business.donate)} AZ`;
  }

  private formatTrailerInfo(trailer: IShinoaAPIPlayerTrailer): string {
    return `№${trailer.id} | В шкафу: $${nws(trailer.money)}`;
  }

  private async getPlayerPropertyData(nickname: number | string, server: number) {
    try {
      const answer = await Shinoa.player(nickname, server);
      return {
        success: true,
        data: {
          cars: answer.data.data.cars,
          house: answer.data.data.house,
          business: answer.data.data.business,
          trailer: answer.data.data.trailer
        }
      };
    } catch (e: any) {
      logger.error(e);
      const errorMessage = e.response?.message ? `⚠️ Ошибка от Shinoa: ${e.response.message}` : `⚠️ Ошибка от Shinoa: ${e.message} [#${e.statusCode || 'N/A'}]`;
      return { success: false, error: errorMessage };
    }
  }

  async build(options: PlayerPropertyOptions): Promise<PlayerPropertyResult> {
    const { player, server } = options;

    const playerPropertyDataResult = await this.getPlayerPropertyData(player, server);
    if (!playerPropertyDataResult.success) {
      return { success: false, error: playerPropertyDataResult.error! };
    }

    const playerProperty = playerPropertyDataResult.data!;
    const serverName = await getServerInfo(server).then((r) => r?.shortName ?? 'Неизвестный');

    const messages = [`📦 Имущество игрока ${player}`, `🌐 Сервер: ${serverName} (${server})`];

    messages.push('');
    messages.push(`<b>🚗 Транспорт (${playerProperty.cars.length} шт.)</b>`);
    if (!playerProperty.cars || playerProperty.cars.length === 0) {
      messages.push('- Отсутствует');
    } else {
      for (const record of playerProperty.cars) {
        messages.push(this.formatCarInfo(record, server));
      }
    }

    messages.push('');
    messages.push(`<b>🏠 Дома (${playerProperty.house.length} шт.)</b>`);
    if (!playerProperty.house || playerProperty.house.length === 0) {
      messages.push('- Отсутствуют');
    } else {
      for (const record of playerProperty.house) {
        messages.push(this.formatHouseInfo(record));
      }
    }

    messages.push('');
    messages.push(`<b>💼 Бизнесы (${playerProperty.business.length} шт.)</b>`);
    if (!playerProperty.business || playerProperty.business.length === 0) {
      messages.push('- Отсутствуют');
    } else {
      for (const record of playerProperty.business) {
        messages.push(this.formatBusinessInfo(record));
      }
    }

    messages.push('');
    messages.push(`<b>🚐 Трейлер</b>`);
    if (!playerProperty.trailer) {
      messages.push('- Отсутствует');
    } else {
      messages.push(this.formatTrailerInfo(playerProperty.trailer));
    }

    return {
      success: true,
      data: buildMessageAsHTML(messages.join('\n'))
    };
  }
}

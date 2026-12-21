import { MessageContext } from 'vk-io';
import { getServerInfo } from '~/constants';
import { createLogsParser } from '~/logs-parser';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import fetchIpLocation from '~/helpers/fetchIpLocation';
import ShinoaAPI from '~/structures/Shinoa';
import getDistanceFromLatLonInKm from '~/helpers/getDistanceFromLatLonInKm';
import { KeyboardBuilder } from 'vk-io';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import logger from '~/logger';

class GetIPCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'getip',
        description: 'Посмотреть регистрационные данные игрока'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
        typeAccess: 'tech',
        aliases: [],
        devOnly: false,
        category: 'Tech',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        logsCommand: true
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const player = args[0];
    const server = Number(args[1] ?? ctx.userdata.techUser?.server);

    if (!player || isNaN(server)) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [uid/nick] [server]`);
      return;
    }

    if (isServerNumberInvalid(server, true, true, true)) {
      await SendVK.danger(ctx, 'Номер сервера указан неверно!');
      return;
    }

    const techUser = ctx.userdata.techUser!;
    if (techUser.access <= 3 && server !== techUser.server) {
      await SendVK.danger(ctx, 'Ваш уровень доступа не позволяет проверять игроков с чужих серверов!');
      return;
    }

    const serverInfo = await getServerInfo(server);
    if (!serverInfo) {
      await SendVK.danger(ctx, `Сервера с ID ${server} не существует!`);
      return;
    }

    const abortKey = `${ctx.senderId}_getip_cmd`;

    const message = await ctx.send({
      message: `🔎 Поиск рег. данных игрока ${player} [${serverInfo.name}]`,
      keyboard: new KeyboardBuilder().inline().callbackButton({
        label: 'Отменить операцию',
        color: 'negative',
        payload: {
          command: 'abort',
          key: abortKey
        }
      })
    });

    const parser = createLogsParser(server);
    const result = await parser
      .getLogs({
        server,
        player,
        limit: 100,
        min_period: new Date(Date.now() - 1000 * 60 * 60 * 24 * 365 * 2),
        max_period: new Date(),
        sort: 'desc',
        auto_next_page: false,
        abortKey
      })
      .catch(async (e) => {
        if (e.message === 'canceled') {
          await message.editMessage({ message: `ℹ️ Операция была отменена пользователем` });
          return null;
        }

        logger.error(e);
        return null;
      });

    if (!result) {
      return;
    }

    const playerInfo = result?.player;

    if (!playerInfo) {
      await SendVK.danger(ctx, 'Пользователь не найден в логах за последние 2 года');
      return;
    } else if (!playerInfo.ip.regIp || !playerInfo.ip.lastIp) {
      await SendVK.danger(ctx, `Не удалось получить рег. данные игрока. Отсутствует информация об IP адресах в логах`);
      return;
    }

    const getRegIP = await fetchIpLocation(playerInfo.ip.regIp).catch(() => null);
    const getLastIP = await fetchIpLocation(playerInfo.ip.lastIp).catch(() => null);

    let shinoaAnswer = 'Shinoa: Нет данных';
    if (server < 500) {
      await ShinoaAPI.getAdminInfo(server, player)
        .then(async (r) => {
          const data = r.data.data;
          if (!data || data.length === 0) {
            shinoaAnswer = `Shinoa: Игрок ${player} не найден!`;
            return;
          }

          const user = data[0];
          if (user) {
            if (user.online) {
              shinoaAnswer = `🟢 Сейчас в игре [ID: ${user.online}]`;
            } else {
              shinoaAnswer = `⭕ Был(-а) в сети ${user.time_diff}`;
            }
          } else {
            shinoaAnswer = `Shinoa: Игрок не найден`;
          }
        })
        .catch(async (e) => {
          if (e.response?.message) {
            shinoaAnswer = `⚠️ Ошибка от Shinoa: ${e.response.message}`;
          } else {
            shinoaAnswer = `⚠️ Ошибка от Shinoa: ${e.message} [#${e.statusCode || 'N/A'}]`;
          }
        });
    }

    let distance = 'Неизвестно';
    if (getRegIP?.lat && getRegIP?.lon && getLastIP?.lat && getLastIP?.lon) {
      distance = Math.floor(getDistanceFromLatLonInKm(getRegIP?.lat, getRegIP?.lon, getLastIP?.lat, getLastIP?.lon)) + ' км.';
    }

    await message.editMessage({
      message: [
        `🛰 Регистрационные данные`,
        ``,
        `👤 Игрок: ${playerInfo.nickname}` + playerInfo.parsed_data.uid ? `[${playerInfo.parsed_data.uid}]` : '',
        `🌍 Сервер: ${serverInfo.name}`,
        ``,
        `${shinoaAnswer}`,
        ``,
        `ℹ️ R-IP: ${playerInfo.ip.regIp} [${getRegIP?.location ?? 'Неизвестно'}, ${getRegIP?.as ?? 'Неизвестно'}]`,
        `ℹ️ L-IP: ${playerInfo.ip.lastIp} [${getLastIP?.location ?? 'Неизвестно'}, ${getLastIP?.as ?? 'Неизвестно'}]`,
        `Расстояние: ~${distance}`
      ].join('\n')
    });
  }
}

export default new GetIPCommand();

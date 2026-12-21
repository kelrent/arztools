import { getRandomId, Keyboard } from 'vk-io';
import { MessageContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import SendVK from '~/structures/SendVK';
import fetchIpLocation from '~/helpers/fetchIpLocation';
import getDistanceFromLatLonInKm from '~/helpers/getDistanceFromLatLonInKm';
import conferenceService from '~/services/conference.service';
import serversService from '~/services/servers.service';
import vk from '~/bots/vk';
import adminsService from '~/services/admins.service';
import { createLogsParser } from '~/logs-parser';
import logger from '~/logger';

class RequestAcceptButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'requestaccept', description: 'Запрос аццепта' },
      beforeExecute: [],
      settings: {
        type: 'text',
        devOnly: false,
        category: 'Admins',
        isOnlyUserCreateButton: true,
        cooldown: 5,
        disabled: false,
        access: 1,
        typeAccess: 'admins'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не найдены в системе Arizona Admins!');
      return;
    }

    const conference = await conferenceService.getConference(ctx.peerId - 2000000000);
    if (!conference) {
      await SendVK.danger(ctx, 'Данная беседа не привязана ни к одному из серверов!');
      return;
    }

    const serverInfo = await serversService.getServer(conference.server);
    if (!serverInfo) {
      await SendVK.warn(ctx, 'Сервер в базе данных не настроен!');
      return;
    }

    if (ctx.messagePayload['type'] === 'no') {
      await ctx.send('⏳ Выполните описанное выше условие и запросите аццепт снова!');
      return;
    }

    if (ctx.messagePayload['type'] === 'yes') {
      let ft = false;
      const text = {
        lvl: '? LVL',
        accessLogin: '🚫 Не использует Arizona Tools',
        ip: '🚫 Нет информации о IP-Адресах',
        serial: '🚫 Нет информации о серийных номерах',
        button: null as any
      };
      if (ctx.userdata.toolsUser) {
        const inGame = Date.now() / 1000 - new Date(ctx.userdata.toolsUser.updated).getTime() / 1000 < 300;
        text['accessLogin'] = inGame ? '✅ В сети с Arizona Tools' : '🚫 Имеет аккаунт, но не в сети с Arizona Tools';
        text['lvl'] = `${ctx.userdata.toolsUser.level} LVL`;
        if (inGame) {
          if (ctx.userdata.toolsUser.v_ip === ctx.userdata.toolsUser.l_ip) {
            text['ip'] = '✅ Различий в IP адресах нет';
            text['button'] = Keyboard.builder()
              .inline()
              .textButton({
                label: '✅ Подтвердить',
                payload: {
                  command: 'giveaccept',
                  vk: ctx.senderId,
                  peer: ctx.peerId - 2000000000,
                  type: 'yes',
                  nickname: ctx.messagePayload['nickname'],
                  server: ctx.messagePayload['server'],
                  game: false
                },
                color: Keyboard.PRIMARY_COLOR
              })
              .textButton({
                label: '❌ Отклонить',
                payload: {
                  command: 'giveaccept',
                  peer: ctx.peerId - 2000000000,
                  vk: ctx.senderId,
                  type: 'no',
                  nickname: ctx.messagePayload['nickname'],
                  server: ctx.messagePayload['server'],
                  game: false
                },
                color: Keyboard.PRIMARY_COLOR
              });
          } else {
            const [checkInfo, checkInfo1] = await Promise.all([fetchIpLocation(String(ctx.userdata.toolsUser.v_ip)), fetchIpLocation(String(ctx.userdata.toolsUser.l_ip))]);
            let lat1;
            let lon1;
            let lat2;
            let lon2;
            let regIp;
            let lastIp;
            if (checkInfo) {
              lat1 = checkInfo.lat;
              lon1 = checkInfo.lon;
              regIp = `${ctx.userdata.toolsUser.v_ip} [${checkInfo.country} / ${checkInfo.city}]`;
            } else {
              regIp = `${ctx.userdata.toolsUser.v_ip} [Неизвестно]`;
            }

            if (checkInfo1) {
              lat2 = checkInfo1.lat;
              lon2 = checkInfo1.lon;
              lastIp = `${ctx.userdata.toolsUser.v_ip} [${checkInfo1.country} / ${checkInfo1.city}]`;
            } else {
              lastIp = `${ctx.userdata.toolsUser.v_ip} [Неизвестно]`;
            }

            text.button = Keyboard.builder()
              .inline()
              .textButton({
                label: '✅ Подтвердить',
                payload: {
                  command: 'giveaccept',
                  type: 'yes',
                  vk: ctx.senderId,
                  peer: ctx.peerId - 2000000000,
                  nickname: ctx.messagePayload['nickname'],
                  server: ctx.messagePayload['server'],
                  game: false
                },
                color: Keyboard.PRIMARY_COLOR
              })
              .textButton({
                label: '❌ Отклонить',
                payload: {
                  command: 'giveaccept',
                  vk: ctx.senderId,
                  peer: ctx.peerId - 2000000000,
                  type: 'no',
                  nickname: ctx.messagePayload['nickname'],
                  server: ctx.messagePayload['server'],
                  game: false
                },
                color: Keyboard.PRIMARY_COLOR
              })
              .row()
              .textButton({
                label: 'REG IP',
                payload: {
                  command: 'getip',
                  ip: ctx.userdata.toolsUser.r_ip
                },
                color: Keyboard.PRIMARY_COLOR
              })
              .textButton({
                label: 'LAST IP',
                payload: {
                  command: 'getip',
                  ip: ctx.userdata.toolsUser.l_ip
                },
                color: Keyboard.PRIMARY_COLOR
              });

            text.ip = `🚫 Последний IP и текущий IP отличаются:\n- Reg IP: ${regIp}\n- Last IP: ${lastIp}\n- Примерное расстояние: ${getDistanceFromLatLonInKm(Number(lat1), Number(lon1), Number(lat2), Number(lon2))}`;
          }

          if (ctx.userdata.toolsUser.v_serial && ctx.userdata.toolsUser.l_serial) {
            if (ctx.userdata.toolsUser.v_serial === ctx.userdata.toolsUser.l_serial) {
              text.serial = '✅ Различий в серийных номерах нет';
            } else {
              text.serial = '🚫 Найдено различие в серийных номерах';
            }
          } else {
            text.serial = '🚫 Не получена информация о серийных номерах';
          }
        } else {
          text.ip = '🚫 Не получена информация о IP-адресах';
          text.serial = '🚫 Не получена информация о серийных номерах';
          text.button = Keyboard.builder()
            .inline()
            .textButton({
              label: '✅ Подтвердить',
              payload: {
                command: 'giveaccept',
                vk: ctx.senderId,
                peer: ctx.peerId - 2000000000,
                type: 'yes',
                nickname: ctx.messagePayload['nickname'],
                server: ctx.messagePayload['server'],
                game: false
              },
              color: Keyboard.PRIMARY_COLOR
            })
            .textButton({
              label: '❌ Отклонить',
              payload: {
                command: 'giveaccept',
                vk: ctx.senderId,
                peer: ctx.peerId - 2000000000,
                type: 'no',
                nickname: ctx.messagePayload['nickname'],
                server: ctx.messagePayload['server'],
                game: false
              },
              color: Keyboard.PRIMARY_COLOR
            });
        }

        ft = true;
      }

      const gaServer = await adminsService.getAdminsGa(serverInfo.id >= 500 ? 5 : 6, serverInfo.id);
      const gaList = gaServer.map((x) => `@id${x.vkid} (${x.nick})`).join(', ');
      if (!ft) {
        text.button = Keyboard.builder()
          .inline()
          .textButton({
            label: '✅ Подтвердить',
            payload: {
              command: 'giveaccept',
              vk: ctx.senderId,
              peer: ctx.peerId - 2000000000,
              type: 'yes',
              nickname: ctx.messagePayload['nickname'],
              server: ctx.messagePayload['server'],
              game: false
            },
            color: Keyboard.PRIMARY_COLOR
          })
          .textButton({
            label: '❌ Отклонить',
            payload: {
              command: 'giveaccept',
              type: 'no',
              vk: ctx.senderId,
              peer: ctx.peerId - 2000000000,
              nickname: ctx.messagePayload['nickname'],
              server: ctx.messagePayload['server'],
              game: false
            },
            color: Keyboard.PRIMARY_COLOR
          });
      }

      const parser = createLogsParser(ctx.userdata.adminUser.server);
      const result = await parser
        .getLogs({
          server: ctx.userdata.adminUser.server,
          player: ctx.userdata.adminUser.nick,
          limit: 100,
          sort: 'desc',
          auto_next_page: false
        })
        .catch(async (e) => {
          logger.error(e);
          return null;
        });

      if (!result) {
        return;
      }

      const playerInfo = result.player;

      const logsAnswer = [];
      if (!playerInfo) {
        logsAnswer.push('🚫 Пользователь не найден');
      } else {
        if (!playerInfo.ip.regIp || !playerInfo.ip.lastIp) {
          logsAnswer.push('🚫 Нет данных об IP адресах');
        } else {
          const getRegIP = await fetchIpLocation(playerInfo.ip.regIp);
          const getLastIP = await fetchIpLocation(playerInfo.ip.lastIp);

          const distanceInKm =
            getRegIP?.lat && getRegIP?.lon && getLastIP?.lat && getLastIP?.lon ? Math.floor(getDistanceFromLatLonInKm(getRegIP.lat, getRegIP.lon, getLastIP.lat, getLastIP.lon)) : undefined;
          const distance = distanceInKm === undefined ? 'Неизвестно' : `~${distanceInKm} км.`;

          logsAnswer.push(`REG IP: ${playerInfo.ip.regIp} [${getRegIP?.location ?? 'Неизвестно'}]`);
          logsAnswer.push(`LAST IP: ${playerInfo.ip.lastIp} [${getLastIP?.location ?? 'Неизвестно'}]`);
          logsAnswer.push(`Расстояние: ${distance}`);
        }
      }

      const nickname = `@id${ctx.senderId} (${ctx.userdata.adminUser.nick})`;
      const textItog = [
        '❗ Запрос аццепта',
        '',
        `👥 Администратор: ${nickname} [${ctx.userdata.adminUser.lvl}]`,
        '📨 Запрошено из админ-беседы',
        '',
        'Информация:',
        text.accessLogin,
        text.ip,
        text.serial,
        '',
        'Информация из логов:',
        logsAnswer.join('\n'),
        '',
        `😇 Пользователь подтвердил, что запросил код на почту ${serverInfo.acceptnick}`,
        ''
      ];

      if (ctx.userdata.adminUser.access >= 8) {
        textItog.push('😇 Поскольку вы являетесь разработчиком, то сообщение доставлено напрямую вам');
      } else {
        textItog.push(gaList);
      }

      const cfList = await conferenceService.getConferenceAccepts(conference.server);
      for (const cf of cfList) {
        await vk.client.api.messages.send({
          peer_id: ctx.userdata.adminUser.access >= 8 ? ctx.senderId : cf.peer + 2000000000,
          keyboard: text.button,
          message: textItog.join('\n'),
          random_id: getRandomId()
        });

        if (ctx.userdata.adminUser.access >= 8) {
          break;
        }
      }

      if (cfList.length === 0) {
        await ctx.send('❤️ Не найдено ни одной беседы с руководством сервера!');
      } else {
        await ctx.send(`💚 Аццепт успешно запрошен для аккаунта ${ctx.messagePayload['nickname']} [${text.lvl}] (Сервер №${serverInfo.id})!`);
      }
    }
  }
}

export default new RequestAcceptButton();

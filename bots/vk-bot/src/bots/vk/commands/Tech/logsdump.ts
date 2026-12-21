import { MessageContext } from 'vk-io';
import { getServerInfo } from '~/constants';
import { createLogsParser } from '~/logs-parser';
import { SITES_DIR } from '~/envs';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import isValidDate from '~/helpers/isValidDate';
import parseDate from '~/helpers/parseDate';
import generateHashFromString from '~/helpers/generateHashFromString';
import * as path from 'node:path';
import fileExists from '~/helpers/fileExists';
import fs from 'fs/promises';
import logger from '~/logger';
import { KeyboardBuilder } from 'vk-io';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import { dateToHuman } from '~/helpers/dateFormatHelper';

class LogsDumpCommnad extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'logsdump',
        description: 'Получить все логи игрока за определённый период'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 3,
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
    if (!args || args.length < 4) {
      await SendVK.usage(
        ctx,
        [
          `${ctx.userdata.cmdOnly} [nick] [server] [начальная дата] [конечная дата]`,
          '',
          '💡 Дополнительная информация:',
          '1) Только для серверов Аризоны и Родины',
          '2) Временной диапазон должен быть не более 5 лет',
          '3) Даты указываются в формате ДД.ММ.ГГГГ'
        ].join('\n')
      );
      return;
    }

    const player = args[0];
    const server = Number(args[1]);

    if (isServerNumberInvalid(server, true, true, true)) {
      await SendVK.danger(ctx, 'Номер сервера указан неверно!');
      return;
    }

    const serverInfo = await getServerInfo(server);
    if (!serverInfo) {
      await SendVK.danger(ctx, `Сервера с ID ${server} не существует!`);
      return;
    }

    const { techUser } = ctx.userdata;
    if (techUser && server !== techUser.server && techUser.access < 5) {
      await SendVK.danger(ctx, 'Ваш уровень доступа не позволяет запрашивать логи с чужого сервера!');
      return;
    }

    let minDate: Date | string = args[2].replace(/,/g, '.');
    let maxDate: Date | string = args[3].replace(/,/g, '.');
    if (!isValidDate(minDate)) {
      await SendVK.danger(ctx, 'Формат начальной даты указан неверно!\nОжидалась дата в формате: ДД.ММ.ГГГГ');
      return;
    } else {
      const parsedMinDate = parseDate(minDate);
      minDate = new Date(parsedMinDate);
      minDate.setHours(0, 0, 0, 0);
    }

    if (!isValidDate(maxDate)) {
      await SendVK.danger(ctx, 'Формат начальной даты указан неверно!\nОжидалась дата в формате: ДД.ММ.ГГГГ');
      return;
    } else {
      const parsedMinDate = parseDate(maxDate);
      maxDate = new Date(parsedMinDate);
      maxDate.setHours(23, 59, 59, 999);
    }

    const daysRange = (maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24);
    if (daysRange <= 0) {
      await SendVK.danger(ctx, 'Начальная дата равна или позднее конечной!');
      return;
    }

    if (daysRange > 365 * 5) {
      await SendVK.danger(ctx, 'Слишком большой промежуток (более 5 лет)!');
      return;
    }

    const abortKey = `${ctx.senderId}_logsdump_cmd`;

    const message = await ctx.reply({
      message: `🕛 | Идёт сбор всех логов пользователя ${player} [${serverInfo.name}] в период с ${dateToHuman(minDate, false)} по ${dateToHuman(maxDate, false)}. Это может занять длительный промежуток времени, пожалуйста, сохраняйте терпение...`,
      keyboard: new KeyboardBuilder().inline().callbackButton({
        label: 'Отменить операцию',
        color: 'negative',
        payload: {
          command: 'abort',
          key: abortKey
        }
      })
    });

    const fileName = generateHashFromString(`${player}_${server}_${minDate}_${maxDate}`) + '.txt';
    const dumpPath = path.join(SITES_DIR, 'storage.arztools.tech', 'tech', 'logdumps', fileName);
    const isExists = await fileExists(dumpPath);
    if (isExists) {
      let fileSize = await fs.stat(dumpPath).then((stats) => Math.round(stats.size / 1024) + ' KB');

      await message.editMessage({
        message: [
          `✅ Все логи пользователя ${player} с сервера ${serverInfo.name} за период с ${dateToHuman(minDate, false)} по ${dateToHuman(maxDate, false)}`,
          '',
          `ℹ️ Результат уже был запрошен ранее (взято из кэша)`,
          '',
          'Ссылка на файл действительна в течении 3 ч.'
        ].join('\n'),
        keyboard: new KeyboardBuilder().inline().urlButton({
          label: `📥 Скачать файл (${fileSize})`,
          url: 'https://storage.arztools.tech/tech/logdumps/' + fileName
        })
      });
    } else {
      const parser = createLogsParser(server);
      const result = await parser
        .getLogs({
          server,
          player: player,
          limit: 1000,
          sort: 'desc',
          auto_next_page: true,
          min_period: minDate,
          max_period: maxDate,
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

      try {
        await fs.mkdir(path.dirname(dumpPath), { recursive: true });

        let fileSize = '0 KB';
        for (const log of result.logs) {
          let log_str = `${log.date} | ${log.raw}`;
          const nl = log.data.find((v) => v.nickname === player);
          if (nl) {
            log_str += ` [R-IP: ${nl.ip.regIp} | L-IP: ${nl.ip.lastIp}]`;
          }

          try {
            await fs.appendFile(dumpPath, log_str + '\n');
            fileSize = await fs.stat(dumpPath).then((stats) => Math.round(stats.size / 1024) + ' KB');
          } catch (error) {
            logger.error(error);
          }
        }

        await message.deleteMessage({ delete_for_all: true }).catch(() => { });
        await ctx.reply({
          message: [
            `✅ Все логи пользователя ${player} с сервера ${serverInfo.name} за период с ${dateToHuman(minDate, false)} по ${dateToHuman(maxDate, false)}`,
            '',
            'Ссылка на файл действительна в течении 3 ч.'
          ].join('\n'),
          keyboard: new KeyboardBuilder().inline().urlButton({
            label: `📥 Скачать файл (${fileSize})`,
            url: 'https://storage.arztools.tech/tech/logdumps/' + fileName
          })
        });
      } catch (error) {
        await message.deleteMessage({ delete_for_all: true }).catch(() => { });
        await SendVK.danger(ctx, `Не удалось выполнить запрос, попробуйте позже..`);
        logger.error(error);
      }
    }
  }
}

export default new LogsDumpCommnad();

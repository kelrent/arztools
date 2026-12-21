import { KeyboardBuilder } from 'vk-io';
import { MessageContext } from 'vk-io';
import { arizonaForumService, IForumServer, rodinaForumService } from '~/forum/forum-service';
import { formatedAliases } from '~/forum/alias';
import { CreateServerParseProcessOptions, IServerParse } from '~/forum/types';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import logger from '~/logger';
import isUserCanUseAlias from '~/helpers/isUserCanUseAlias';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import plural from '~/helpers/plural';
import { formatDuration } from '~/helpers/dateFormatHelper';

class JBPlusCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'jb+', description: 'Подробный список разделов для статистики форума' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: ['жб+'],
        devOnly: false,
        category: 'Forum',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 15,
        disabled: false,
        access: 1,
        typeAccess: 'admins',
        specialAccess: { tech: 1 }
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    let selfServer = 0;
    let canSearchOtherServer = false;
    let maxDaysRange = 30;

    const { techUser, adminUser } = ctx.userdata;
    if (techUser && techUser.access > 0) {
      canSearchOtherServer = techUser.access >= 4;
      selfServer = techUser.server;
    } else if (adminUser && adminUser.access > 0) {
      canSearchOtherServer = adminUser.access >= 5;
      selfServer = adminUser.server;
    } else {
      SendVK.danger(ctx, 'У вас недостаточно прав для использования этой команды!');
      return;
    }

    if (canSearchOtherServer) {
      maxDaysRange = 365;
    }

    if (args.length === 0) {
      const forumList = formatedAliases.filter((e) => e.server.number === selfServer);
      const forumMap = new Map<number, { name: string; aliases: Set<string> }>();

      forumList.forEach((forum) => {
        forum.aliases.forEach(([alias, obj]) => {
          if (!forumMap.has(obj.id)) {
            forumMap.set(obj.id, { name: obj.name, aliases: new Set() });
          }

          if (forumMap.has(obj.id)) {
            forumMap.get(obj.id)?.aliases.add(alias);
          }
        });
      });

      const text = Array.from(forumMap.values())
        .map(({ name, aliases }) => `${name} - ${Array.from(aliases).join(', ')}`)
        .join('\n');

      SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [раздел] [дни (1-365)] [сервер]\n\n💡 Доступные разделы для вашего сервера:\n${text}\n\n🌍 Узнать разделы другого сервера: ${ctx.userdata.cmdOnly} [сервер]`);
      return;
    }

    if (args.length === 1 && !isNaN(+args[0])) {
      const server = +args[0];

      if (isServerNumberInvalid(server, true, true, false)) {
        await SendVK.danger(ctx, `Номер сервера указан неверно!`);
        return;
      }

      if (server !== selfServer && !canSearchOtherServer) {
        await SendVK.danger(ctx, `Ваш уровень доступа не позволяет проверять чужие сервера!`);
        return;
      }

      const forumList = formatedAliases.filter((e) => e.server.number === server);
      const forumMap = new Map<number, { name: string; aliases: Set<string> }>();

      forumList.forEach((forum) => {
        forum.aliases.forEach(([alias, obj]) => {
          if (!forumMap.has(obj.id)) {
            forumMap.set(obj.id, { name: obj.name, aliases: new Set() });
          }

          if (forumMap.has(obj.id)) {
            forumMap.get(obj.id)?.aliases.add(alias);
          }
        });
      });

      const serverInfo = formatedAliases.find((e) => e.server.number === server);
      const serverName = serverInfo ? serverInfo.server.name : `Сервер ${server}`;

      const text = Array.from(forumMap.values())
        .map(({ name, aliases }) => `${name} - ${Array.from(aliases).join(', ')}`)
        .join('\n');

      await ctx.send(`🌍 Доступные разделы для ${serverName}:\n\n${text}\n\nИспользование: ${ctx.userdata.cmdOnly} [раздел] [дни (1-365)] ${server}`);
      return;
    }

    const alias = args[0];
    const days = Number(args[1] ?? 7);
    const server = Number(args[2] ?? selfServer);

    if (isServerNumberInvalid(server, true, true, false)) {
      await SendVK.warn(ctx, `Номер сервера указан неверно!`);
      return;
    } else if (server !== selfServer && !canSearchOtherServer) {
      await SendVK.warn(ctx, `Ваш уровень доступа не позволяет проверять чужие сервера!`);
      return;
    }

    if (isNaN(days) || days < 1 || days > 365) {
      await SendVK.warn(ctx, 'Количество дней должно быть числом от 1 до 365!');
      return;
    }

    const isTech = ['tech', 'тех'].includes(alias);
    const isMobile = server >= 100 && server <= 199;

    if (days > maxDaysRange) {
      await SendVK.warn(ctx, `Ваш уровень доступа позволяет просматривать максимум ${maxDaysRange} дней!`);
      return;
    }

    if (adminUser) {
      const aliasCheck = await isUserCanUseAlias(adminUser.access, alias, false, isTech);
      if (aliasCheck === 'not_found') {
        await SendVK.danger(ctx, 'Указанный раздел не найден');
        return;
      }

      if (aliasCheck === 'denined') {
        await SendVK.warn(ctx, 'Ваш уровень доступа не позволяет смотреть информацию о данном разделе');
        return;
      }
    }

    const filterServerType = (e: { server: IForumServer }) => {
      return e.server.type === (isMobile ? 'mobile' : server >= 500 ? 'crmp' : 'samp');
    };

    let needParse: IServerParse | null = null;
    if (isTech) {
      const serverList = formatedAliases.filter(filterServerType);
      const serverInfo = serverList.find((s) => s.server.number === server);
      if (!serverInfo) {
        await SendVK.danger(ctx, 'Указанный сервер не найден');
        return;
      }

      needParse = {
        name: serverInfo.server.name,
        title: 'Технический раздел',
        url: serverInfo.server.techUrl,
        type: serverInfo.server.type
      };
    } else {
      const serverList = formatedAliases.filter(filterServerType);
      const serverInfo = serverList.find((s) => s.server.number === server);
      if (!serverInfo) {
        await SendVK.danger(ctx, 'Указанный сервер не найден');
        return;
      }

      const thread = serverInfo.aliases.find(([aliass]) => alias === aliass);
      if (!thread) {
        await SendVK.danger(ctx, 'Указанный раздел не найден');
        return;
      }

      const [, section] = thread;
      needParse = {
        name: serverInfo.server.name,
        title: section.name,
        url: section.url,
        type: serverInfo.server.type
      };
    }

    await this.createParseProcess({ ctx, days, needParse });
  }

  async createParseProcess({ ctx, days, needParse }: CreateServerParseProcessOptions) {
    if (!needParse || !needParse.url) {
      await SendVK.danger(ctx, 'Указанный раздел жалоб не найден');
      return;
    }

    const message = await ctx.send(`⚙️ Собираю информацию о "${needParse.title}" на сервере ${needParse.name}`);
    try {
      const title = `Статистика за ${plural(days, 'день', 'дня', 'дней', true)} | ${needParse.name} | ${needParse.title}`;
      const { stats: parsed } = needParse.type === 'crmp'
        ? await rodinaForumService.parseThreads(needParse.url, days)
        : await arizonaForumService.parseThreads(needParse.url, days);

      let allReportsForCheck = 0;
      let pinnedReports = 0, maxPinnedReportTime = -1;
      let considReports = 0, maxConsidReportsTime = -1;
      let notTransmittedReports = 0, maxNotTransmittedReportTime = -1;
      const themeList: string[] = [];
      let themes = '';

      for (const thread of parsed) {
        if (thread.status.isLocked) {
          continue;
        }

        allReportsForCheck++;
        const toDate = new Date();
        const date = +Math.round(toDate.getTime() / 1000) - +Math.round(thread.latestTime.getTime() / 1000);

        if (date / 3600 > 24) {
          themeList.push((needParse.type === 'crmp' ? rodinaForumService.baseURL : arizonaForumService.baseURL) + thread.urlTheme);
        }

        if (thread.latestTime.getTime() === thread.createTime.getTime()) {
          notTransmittedReports++;
          if (maxNotTransmittedReportTime === -1 || maxNotTransmittedReportTime > thread.createTime.getTime()) {
            maxNotTransmittedReportTime = thread.createTime.getTime();
          }
        }

        if (thread.status.isPinned) {
          pinnedReports++;
          if (maxPinnedReportTime === -1 || maxPinnedReportTime > thread.createTime.getTime()) {
            maxPinnedReportTime = thread.createTime.getTime();
          }
        }

        if (thread.label.includes('рассмотрени')) {
          considReports++;
          if (maxConsidReportsTime === -1 || maxConsidReportsTime > thread.createTime.getTime()) {
            maxConsidReportsTime = thread.createTime.getTime();
          }
        }
      }

      let ct = 0;
      for (const th of themeList) {
        ct++;
        themes += `${ct}) ${th}\n`;
      }

      const calcTime = (t: number) => (t <= -1 ? 'Нет жалоб' : formatDuration((Date.now() - t) / 1000));
      const text = `${title}\n\n📄 Всего жалоб на проверку: ${allReportsForCheck}\n📄 Жалобы в закрепе: ${pinnedReports} | 🕚 ${calcTime(maxPinnedReportTime)}\n📄 На рассмотрении: ${considReports} | 🕚 ${calcTime(maxConsidReportsTime)}\n📄 Не переданные ЖБ: ${notTransmittedReports} | 🕚 ${calcTime(maxNotTransmittedReportTime)}${themeList.length > 0 ? `\n\n🔐 Жалобы, открытые более 24-х часов:\n${themes}` : ''}`;
      await message.editMessage({
        message: text,
        dont_parse_links: true,
        keyboard: new KeyboardBuilder()
          .inline()
          .urlButton({
            label: 'На рассмотрении',
            url: `${needParse.type === 'crmp' ? rodinaForumService.baseURL : arizonaForumService.baseURL}/${needParse.url}/?prefix_id=${needParse.type === 'crmp' ? 2 : 15}`
          })
          .urlButton({
            label: 'На рассмотрении ГА',
            url: `${needParse.type === 'crmp' ? rodinaForumService.baseURL : arizonaForumService.baseURL}/${needParse.url}/?prefix_id=${needParse.type === 'crmp' ? 2 : 25}`
          })
          .row()
          .urlButton({
            label: 'Открыть раздел',
            url: `${needParse.type === 'crmp' ? rodinaForumService.baseURL : arizonaForumService.baseURL}/${needParse.url}`
          })
      });
    } catch (error: any) {
      logger.error(error);

      let errorMessage = '⛔️ Произошла ошибка при сборе информации с форума, попробуйте позже..';

      if (error.response?.status === 503) {
        errorMessage = '⛔️ Форум временно недоступен (Ошибка 503), попробуйте позже...';
      } else if (error.code === 'ECONNABORTED') {
        errorMessage = '⛔️ Превышено время ожидания ответа от форума, попробуйте позже..';
      } else if (error.message?.includes('ForumError')) {
        errorMessage = '⛔️ Ошибка подключения к форуму, сообщите разработчику бота';
      }

      await message.editMessage({
        message: errorMessage
      });
    }
  }
}

export default new JBPlusCommand();

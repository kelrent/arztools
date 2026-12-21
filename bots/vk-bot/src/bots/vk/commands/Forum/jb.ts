import { KeyboardBuilder } from 'vk-io';
import { MessageContext } from 'vk-io';
import { arizonaForumService, IForumServer, rodinaForumService } from '~/forum/forum-service';
import { CreateServerParseProcessOptions, IServerParse } from '~/forum/types';
import { formatedAliases } from '~/forum/alias';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import logger from '~/logger';
import isUserCanUseAlias from '~/helpers/isUserCanUseAlias';
import isServerNumberInvalid from '~/helpers/isServerNumberInvalid';
import plural from '~/helpers/plural';
import { formatDuration } from '~/helpers/dateFormatHelper';

class JBCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'жб', description: 'Список разделов для статистики форума' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: ['jb'],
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
      await SendVK.danger(ctx, 'Указанный раздел не найден');
      return;
    }

    const message = await ctx.send(`⚙️ Собираю информацию о "${needParse.title}" на сервере ${needParse.name}`);

    try {
      const title = `Статистика за ${plural(days, 'день', 'дня', 'дней', true)} | ${needParse.name} | ${needParse.title}`;
      const { pageCount, stats: parsed } = needParse.type === 'crmp'
        ? await rodinaForumService.parseThreads(needParse.url, days)
        : await arizonaForumService.parseThreads(needParse.url, days);

      let lockedCount = 0;
      let pinnedCount = 0;
      let unpinnedCount = 0;
      let open = 0;
      let vCount = 0;
      const whoClosed: Record<string, number> = {};
      const closesTimes: number[] = [];

      for (const thread of parsed) {
        if (thread.label === 'На рассмотрении') {
          vCount++;
        }

        if (thread.status.isLocked && thread.status.isPinned) {
          continue;
        }

        if (thread.status.isPinned) {
          pinnedCount++;
        }

        if (!thread.status.isPinned && !thread.status.isLocked) {
          unpinnedCount++;
        }

        if (!thread.status.isLocked) {
          open++;
        }

        if (thread.status.isLocked) {
          lockedCount++;
          closesTimes.push(thread.latestTime.getTime() - thread.createTime.getTime());
          if (!(String(thread.latestUser) in whoClosed)) {
            whoClosed[String(thread.latestUser)] = 0;
          }

          whoClosed[String(thread.latestUser)]++;
        }
      }

      let closesTime = 0;
      for (const t of closesTimes) {
        closesTime += t;
      }

      closesTime /= closesTimes.length;
      if (Number.isNaN(closesTime)) {
        closesTime = 0;
      }

      const stata = Object.entries(whoClosed)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .reduce((acc, [user, count], index) => {
          const emojies = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
          acc += `${emojies[index] ?? '👤'} ${user} закрыл(-а) ${count} жалоб [${((count / lockedCount) * 100).toFixed(2)}%]\n`;
          return acc;
        }, '');
      const text = `👻 ${title} 👻\n\n📁 На рассмотрении: ${vCount}\n📌 Закреплено: ${pinnedCount}\n📌 Не закреплено: ${unpinnedCount}\n🔒 Закрыто: ${lockedCount}\n🔓 Открыто: ${open}\n🔔 Среднее время закрытия: ${formatDuration(closesTime / 1000)}\n\n${stata}\n\n📄 Страниц с жалобами: ${pageCount}`;

      await message.editMessage({
        message: text,
        keyboard: new KeyboardBuilder().inline().urlButton({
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

export default new JBCommand();

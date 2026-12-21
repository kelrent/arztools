import { arizonaForumService, rodinaForumService } from '~/forum/forum-service';
import { IResultsTech, IServerParse } from '~/forum/types';
import getOldestComplaint from '~/helpers/getOldestComplaint';
import timeSinceLastResponse from '~/helpers/timeSinceLastResponse';
import wait from '~/helpers/wait';
import logger from '~/logger';
import buildMessageAsHTML from '~/helpers/buildMessageAsHTML';

class TechStatsService {
  async parseTechStats(needParse: IServerParse[], days: number): Promise<IResultsTech[]> {
    const results: IResultsTech[] = [];

    for (const parseNeed of needParse) {
      try {
        const parsed = parseNeed.type === 'crmp'
          ? (await rodinaForumService.parseThreads(String(parseNeed.url), days)).stats
          : (await arizonaForumService.parseThreads(String(parseNeed.url), days)).stats;

        const threads = parsed.filter((thread) => !thread.status.isPinned && !thread.status.isLocked);
        const findOldThread = getOldestComplaint(threads);
        const time = findOldThread ? timeSinceLastResponse(findOldThread) : { string: '', emoji: '✅', hours: 0, hasManyHour: false, hasManyHourTechCf: false };

        const baseUrl = parseNeed.type === 'crmp' ? rodinaForumService.baseURL : arizonaForumService.baseURL;
        const sectionUrl = baseUrl + String(parseNeed.url);

        results.push({
          serverName: `${time.emoji}${parseNeed.name}`,
          count: threads.length,
          status: 'success',
          urlOldThread:
            findOldThread?.urlTheme && !['✅'].includes(time.emoji)
              ? baseUrl + `${findOldThread?.urlTheme}`
              : 'Не найдено',
          sectionUrl,
          time: findOldThread ? time.string : 'Не найдено',
          hours: time.hours,
          hasManyHour: time.hasManyHour,
          hasManyHourTechCf: time.hasManyHourTechCf
        });
        await wait(3000);
      } catch (err) {
        logger.error(err);
        results.push({
          serverName: parseNeed.name,
          count: 0,
          status: 'error',
          reason: err?.toString(),
          time: 'Не найдено'
        });
        await wait(3000);
      }
    }

    return results;
  }

  formatStatsMessage(results: IResultsTech[], title: string, sort: boolean = true): { message: string; format_data: string } {
    const sortedResults = sort ? [...results].sort((a, b) => (b.hours || 0) - (a.hours || 0)) : results;

    const lines = sortedResults.map((result) => {
      if (result.status === 'error') {
        return `${result.serverName} (ERROR) | Жалоб: ${result.count} | ${result.time}`;
      }

      const linkUrl = result.urlOldThread && result.urlOldThread !== 'Не найдено'
        ? result.urlOldThread
        : result.sectionUrl || '';

      const serverNamePart = linkUrl
        ? `<a href="${linkUrl}">${result.serverName}</a>`
        : result.serverName;

      const timePart = result.time === 'Не найдено' ? 'Не найдено' : result.time;

      return `${serverNamePart} | Жалоб: ${result.count} | ${timePart}`;
    });

    const fullMessage = `${title}\n\n${lines.join('\n')}`;

    return buildMessageAsHTML(fullMessage);
  }
}

export default new TechStatsService();


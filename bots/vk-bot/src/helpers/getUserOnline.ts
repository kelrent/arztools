import calculateUserInfo from '~/helpers/calculateUserInfo';
import { createLogsParser, ProgressCallback } from '~/logs-parser';

export default async (nick: string, server: number, minPeriod: Date, maxPeriod: Date, progressCallback?: ProgressCallback, abortKey?: string) => {
  minPeriod.setUTCHours(0, 0, 0);
  maxPeriod.setUTCHours(23, 59, 59);

  const parser = createLogsParser(server);
  const dataResult = await parser.getLogs(
    {
      server: server,
      player: nick,
      limit: 1000,
      sort: 'desc',
      auto_next_page: true,
      type: ['login', 'admin_salary_add', 'skick', 'kick', 'disconnect', 'jail', 'rmute', 'ban', 'banip', 'mute', 'warn', 'unban', 'report_answer', 'ao_chat', 'pm', 'recon'],
      min_period: minPeriod,
      max_period: maxPeriod,
      abortKey
    },
    {
      onProgress: progressCallback
    }
  );

  if (!dataResult) {
    return null;
  }

  return calculateUserInfo(dataResult.logs, minPeriod, maxPeriod);
};

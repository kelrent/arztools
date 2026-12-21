import adminsService from '~/services/admins.service';
import getUserOnline from './getUserOnline';

export default async (nick: string, server: number, type: number) => {
  // Errors
  if (!nick) {
    return { error: { error_code: 1, error_msg: 'nick is required param' } };
  }

  if (!server) {
    return { error: { error_code: 1, error_msg: 'server is required param' } };
  }

  if (isNaN(+server)) {
    return { error: { error_code: 1, error_msg: 'server is numeric param' } };
  }

  if (type === undefined || isNaN(+type)) {
    return { error: { error_code: 1, error_msg: 'type is required param' } };
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const firstDate = new Date(today);

  let startDay = 0;
  if (type === 0) {
    startDay = today.getDay() === 0 ? 6 : today.getDay() - 1;
    firstDate.setDate(firstDate.getDate() - startDay);
  } else if (type === 1) {
    startDay = today.getDate() - 7;
    firstDate.setDate(startDay);
  } else if (type === 2) {
    startDay = today.getDay() === 0 ? 6 : today.getDay() - 1;
    firstDate.setDate(firstDate.getDate() - startDay);
    firstDate.setDate(today.getDate() - 8);
  }

  const lastDate = new Date(firstDate);

  lastDate.setDate(firstDate.getDate() + 7);
  lastDate.setUTCHours(23, 59, 59);

  const getInfo = await getUserOnline(nick, +server, firstDate, lastDate);

  const infoJson: any = {
    nick,
    server: +server,
    type: type === 0 ? 'Текущая неделя' : type === 1 ? 'Последние 7 дней' : 'Прошлая неделя',
    firstDate,
    lastDate
  };

  if (!getInfo) {
    infoJson.error = { error_code: 2, error_msg: 'Failed to get information from logs' };
    return infoJson;
  }

  infoJson.data = getInfo;

  const dataValues = Object.values(getInfo);
  const allDataValues: { [key: string]: number } = {};

  Object.assign(allDataValues, dataValues[0]);
  const adminLevels = [];

  for (const i in dataValues) {
    if (+i === 0) continue;

    const data = dataValues[i];
    for (const k in data) {
      const v = data[k];
      if (k === 'admin_level') {
        if (v !== -1) adminLevels.push(+v);

        continue;
      }

      allDataValues[k] += v;
    }
  }
  // @ts-ignore
  if (adminLevels.at(-1)) allDataValues['admin_level'] = adminLevels.at(-1);

  infoJson.allData = allDataValues;

  const scores: any = await adminsService.getScores(+server);

  if (scores && typeof scores === 'object') {
    if (scores.status) {
      const score = scores.counting[allDataValues['admin_level']] ?? null;
      if (score !== null) {
        const tax = scores.tax[allDataValues['admin_level']] ?? 0;

        const scoreObject: { [key: string]: number | { [key: string]: number } } = {
          online: +score.online !== 0 ? +(allDataValues['online'] / +score.online).toFixed(2) : 0,
          ban: +score.ban !== 0 ? +(allDataValues['ban'] / +score.ban).toFixed(2) : 0,
          jail: +score.jail !== 0 ? +(allDataValues['jail'] / +score.jail).toFixed(2) : 0,
          mute: +score.mute !== 0 ? +(allDataValues['mute'] / +score.mute).toFixed(2) : 0,
          warn: +score.warn !== 0 ? +(allDataValues['warn'] / +score.warn).toFixed(2) : 0,
          report: +score.report !== 0 ? +(allDataValues['report'] / +score.report).toFixed(2) : 0
        };

        // @ts-ignore
        const allSum: number = Object.values(scoreObject).reduce((a, b) => +a + b) ?? 0;

        scoreObject.tax = +tax;
        scoreObject.all = {
          woTax: +allSum.toFixed(2),
          withTax: +(allSum - tax).toFixed(2)
        };

        infoJson.scores = scoreObject;
      }
    }
  }

  return infoJson;
};

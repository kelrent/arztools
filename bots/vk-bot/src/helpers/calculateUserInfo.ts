import createDateRangeArray from '~/helpers/createDateRangeArray';
import getPreviousDateKey from '~/helpers/getPreviousDateKey';
import { LogEntry } from '~/logs-parser';

export default (logEntries: LogEntry[], minPeriod: Date, maxPeriod: Date) => {
  const dayTotals: Record<string, Record<string, number>> = createDateRangeArray(minPeriod, maxPeriod);
  for (const entry of logEntries) {
    const sessionMatch = entry.raw.match(/время\s+(сессии|игры):\s+(\d+):(\d+):(\d+)/);
    const dateMatch = entry.date.match(/(\d+)-(\d+)-(\d+)\s+(\d+):(\d+):(\d+)/);

    if (dateMatch) {
      const dateLog = `${dateMatch[3]}.${dateMatch[2]}.${dateMatch[1]}`;
      const minusDateLog = getPreviousDateKey(dateLog);
      if (dateLog in dayTotals) {
        switch (entry.type) {
          case 'disconnect':
            if (sessionMatch) {
              const [, , sessionHours, sessionMinutes, sessionSeconds] = sessionMatch.map(Number);
              const [, , , , hour, minute, second] = dateMatch.map(Number);

              const sessionInSeconds = sessionHours * 3600 + sessionMinutes * 60 + sessionSeconds;
              const entryTimestamp = hour * 3600 + minute * 60 + second;

              if (entryTimestamp <= sessionInSeconds) {
                const minusDate = sessionInSeconds - entryTimestamp;
                if (minusDateLog in dayTotals) {
                  dayTotals[minusDateLog].online += minusDate;
                }

                dayTotals[dateLog].online += entryTimestamp;
              } else {
                dayTotals[dateLog].online += sessionInSeconds;
              }

              dayTotals[dateLog]['sessions']++;

              dayTotals[dateLog]['admin_level'] = entry.data[0].parsed_data.admlvl ?? -1;
            }

            break;
          case 'login':
          case 'login_setname':
            dayTotals[dateLog]['login']++;
            break;
          case 'admin_salary_add':
            dayTotals[dateLog]['azp']++;
            break;
          case 'property_confirmation':
            dayTotals[dateLog]['opra']++;
            break;
          case 'jail':
            dayTotals[dateLog]['jail']++;
            break;
          case 'skick':
            dayTotals[dateLog]['kick']++;
            break;
          case 'kick':
            dayTotals[dateLog]['kick']++;
            break;
          case 'rmute':
            dayTotals[dateLog]['repmute']++;
            break;
          case 'ban':
            dayTotals[dateLog]['ban']++;
            break;
          case 'mute':
            dayTotals[dateLog]['mute']++;
            break;
          case 'warn':
            dayTotals[dateLog]['warn']++;
            break;
          case 'unban':
            dayTotals[dateLog]['unban']++;
            break;
          case 'report_answer':
            dayTotals[dateLog]['report']++;
            break;
          case 'ao_chat':
            dayTotals[dateLog]['ao_chat']++;
            break;
          case 'pm':
            dayTotals[dateLog]['pm']++;
            break;
          case 'recon':
            dayTotals[dateLog]['recon']++;
            break;
        }
      }
    }
  }
  return dayTotals;
};

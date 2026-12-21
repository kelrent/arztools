import { IForumStat } from '~/forum/forum-service';

export default (complaint: IForumStat) => {
  const now = new Date();
  const timeDiff = now.getTime() - complaint.createTime.getTime();

  const hours = Math.floor(timeDiff / (1000 * 60 * 60));
  const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000);

  return {
    string: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
    emoji: hours >= 24 ? '⛔' : hours >= 16 ? '⚡' : '✅',
    hours,
    hasManyHour: hours >= 20,
    hasManyHourTechCf: hours >= 16
  };
};
